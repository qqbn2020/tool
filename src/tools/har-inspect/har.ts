/**
 * HAR（HTTP Archive）分析：纯 JS 解析，不发请求。
 * 只依赖 HAR 1.2 的 entries 结构，缺失字段一律按 0 / 空处理。
 */

export interface HarEntry {
  index: number
  method: string
  url: string
  host: string
  path: string
  status: number
  statusText: string
  type: string
  time: number
  size: number
  started: string
  error: string
  reqHeaders: [string, string][]
  resHeaders: [string, string][]
  postData: string
}

export interface HarGroup {
  host: string
  count: number
  size: number
  time: number
}

export interface HarReport {
  entries: HarEntry[]
  groups: HarGroup[]
  totalSize: number
  totalTime: number
  errorCount: number
  slowest: HarEntry[]
  statusCount: Record<string, number>
  warnings: string[]
}

const num = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0)

const headerList = (headers: unknown): [string, string][] => {
  if (!Array.isArray(headers)) return []
  const list: [string, string][] = []
  for (const item of headers) {
    if (!item || typeof item !== 'object') continue
    const name = (item as { name?: unknown }).name
    const value = (item as { value?: unknown }).value
    if (typeof name !== 'string') continue
    list.push([name, typeof value === 'string' ? value : String(value ?? '')])
  }
  return list
}

const safeParseUrl = (url: string): { host: string; path: string } => {
  try {
    const parsed = new URL(url)
    return { host: parsed.host, path: parsed.pathname + parsed.search }
  } catch {
    return { host: '(无效 URL)', path: url.slice(0, 120) }
  }
}

export function parseHar(text: string): HarReport {
  if (!text.trim()) throw new Error('请先粘贴或选择 HAR 内容')
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch (err) {
    throw new Error('不是合法的 JSON：' + (err instanceof Error ? err.message : String(err)))
  }
  const log = (json as { log?: unknown }).log
  if (!log || typeof log !== 'object') throw new Error('这个 JSON 里没有 log 字段，看起来不是 HAR 文件')
  const rawEntries = (log as { entries?: unknown }).entries
  if (!Array.isArray(rawEntries) || rawEntries.length === 0) throw new Error('HAR 里没有任何请求记录（log.entries 为空）')

  const warnings: string[] = []
  const entries: HarEntry[] = []
  rawEntries.forEach((raw, index) => {
    if (!raw || typeof raw !== 'object') return
    const item = raw as Record<string, unknown>
    const request = (item.request ?? {}) as Record<string, unknown>
    const response = (item.response ?? {}) as Record<string, unknown>
    const content = (response.content ?? {}) as Record<string, unknown>
    const url = typeof request.url === 'string' ? request.url : ''
    const { host, path } = safeParseUrl(url)
    const postDataRaw = request.postData as Record<string, unknown> | undefined
    let postData = ''
    if (postDataRaw && typeof postDataRaw === 'object') {
      if (typeof postDataRaw.text === 'string') postData = postDataRaw.text
      else if (Array.isArray(postDataRaw.params)) {
        postData = postDataRaw.params
          .map((param) => {
            const entry = param as { name?: unknown; value?: unknown }
            return String(entry.name ?? '') + '=' + String(entry.value ?? '')
          })
          .join('&')
      }
    }
    if (!url) warnings.push('第 ' + (index + 1) + ' 条请求没有 URL，已跳过')
    if (!url) return
    entries.push({
      index,
      method: typeof request.method === 'string' ? request.method.toUpperCase() : 'GET',
      url,
      host,
      path,
      status: num(response.status),
      statusText: typeof response.statusText === 'string' ? response.statusText : '',
      type: typeof response.mimeType === 'string' ? response.mimeType.split(';')[0] : '',
      time: num(item.time),
      size: num(content.size) || num(response.bodySize),
      started: typeof item.startedDateTime === 'string' ? item.startedDateTime : '',
      error: typeof item._error === 'string' ? item._error : '',
      reqHeaders: headerList(request.headers),
      resHeaders: headerList(response.headers),
      postData,
    })
  })

  if (!entries.length) throw new Error('没有解析到可用请求')

  const groupMap = new Map<string, HarGroup>()
  const statusCount: Record<string, number> = {}
  let totalSize = 0
  let totalTime = 0
  let errorCount = 0
  for (const entry of entries) {
    totalSize += entry.size
    totalTime += entry.time
    const bucket = groupMap.get(entry.host) ?? { host: entry.host, count: 0, size: 0, time: 0 }
    bucket.count += 1
    bucket.size += entry.size
    bucket.time += entry.time
    groupMap.set(entry.host, bucket)
    const statusKey = entry.status ? String(entry.status) : entry.error ? '失败' : '无响应'
    statusCount[statusKey] = (statusCount[statusKey] ?? 0) + 1
    if (entry.status >= 400 || entry.error) errorCount += 1
  }

  const groups = [...groupMap.values()].sort((a, b) => b.size - a.size || b.count - a.count)
  const slowest = [...entries].sort((a, b) => b.time - a.time).slice(0, 10)

  return { entries, groups, totalSize, totalTime, errorCount, slowest, statusCount, warnings }
}

/** 单条请求导出为 cURL */
export function toCurl(entry: HarEntry): string {
  const skip = new Set([':authority', ':method', ':path', ':scheme', 'content-length', 'host'])
  const parts: string[] = ['curl -X ' + entry.method + " '" + entry.url.replace(/'/g, "'\\''") + "'"]
  const relevant = entry.reqHeaders.filter(([name]) => !skip.has(name.toLowerCase()))
  for (const [name, value] of relevant) {
    parts.push("  -H '" + name + ': ' + value.replace(/'/g, "'\\''") + "'")
  }
  if (entry.postData) {
    const type = entry.reqHeaders.find(([name]) => name.toLowerCase() === 'content-type')?.[1] ?? ''
    if (/json/i.test(type)) parts.push("  --data-raw '" + entry.postData.replace(/'/g, "'\\''") + "'")
    else if (/x-www-form-urlencoded/i.test(type)) parts.push("  --data-urlencode '" + entry.postData.replace(/'/g, "'\\''") + "'")
    else parts.push("  --data-binary '" + entry.postData.replace(/'/g, "'\\''") + "'")
  }
  return parts.join(' \\\n')
}

export const formatBytes = (bytes: number): string => {
  if (!bytes) return '0 B'
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1024 / 1024).toFixed(2) + ' MB'
}

export const formatMs = (ms: number): string => {
  if (!ms) return '0 ms'
  if (ms < 1000) return ms.toFixed(0) + ' ms'
  return (ms / 1000).toFixed(2) + ' s'
}
