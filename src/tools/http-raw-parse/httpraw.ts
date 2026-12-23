/**
 * 原始 HTTP 报文解析：粘贴浏览器的「Copy as HTTP」或 DevTools 里的原始报文，
 * 解析出起始行、头、Cookie、正文，并生成 curl / fetch。
 */

export interface HeaderPair {
  name: string
  value: string
}

export interface QueryPair {
  name: string
  value: string
}

export interface RawHttp {
  kind: 'request' | 'response'
  protocol: string
  method: string
  path: string
  url: string
  query: QueryPair[]
  headers: HeaderPair[]
  cookies: QueryPair[]
  status: number | null
  statusText: string
  body: string
  bodyKind: '无' | 'JSON' | '表单' | '文本' | '二进制（已截断展示）'
  bodyJson?: unknown
  formFields: QueryPair[]
  warnings: string[]
}

const decodePercent = (value: string): string => {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '))
  } catch {
    return value
  }
}

export function parseQueryString(input: string): QueryPair[] {
  const text = input.startsWith('?') ? input.slice(1) : input
  if (!text) return []
  return text
    .split('&')
    .filter((part) => part.length > 0)
    .map((part) => {
      const eq = part.indexOf('=')
      if (eq === -1) return { name: decodePercent(part), value: '' }
      return { name: decodePercent(part.slice(0, eq)), value: decodePercent(part.slice(eq + 1)) }
    })
}

/** 判断正文里是否像二进制：出现大量不可打印字符 */
const looksBinary = (text: string): boolean => {
  let bad = 0
  const sample = text.slice(0, 2000)
  for (let i = 0; i < sample.length; i += 1) {
    const code = sample.charCodeAt(i)
    if (code === 9 || code === 10 || code === 13) continue
    if (code < 32 || code === 0xfffd) bad += 1
  }
  return sample.length > 0 && bad / sample.length > 0.1
}

export function parseRawHttp(input: string): RawHttp {
  const text = input.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  if (!text.trim()) throw new Error('内容是空的')
  if (text.length > 1024 * 1024) throw new Error('报文超过 1MB，请只粘贴单个请求')

  const lines = text.split('\n')
  const warnings: string[] = []
  const headers: HeaderPair[] = []
  let kind: RawHttp['kind'] = 'request'
  let protocol = 'HTTP/1.1'
  let method = ''
  let path = ''
  let status: number | null = null
  let statusText = ''
  let startIndex = 0

  // 跳过可能的空行
  while (startIndex < lines.length && !(lines[startIndex] ?? '').trim()) startIndex += 1
  const firstLine = (lines[startIndex] ?? '').trim()
  if (!firstLine) throw new Error('看不到起始行')

  const requestMatch = firstLine.match(/^([A-Za-z]+)\s+(\S+)\s+(HTTP\/[\d.]+)$/)
  const statusMatch = firstLine.match(/^(HTTP\/[\d.]+)\s+(\d{3})\s*(.*)$/)

  if (requestMatch) {
    method = (requestMatch[1] ?? 'GET').toUpperCase()
    path = requestMatch[2] ?? '/'
    protocol = requestMatch[3] ?? 'HTTP/1.1'
  } else if (statusMatch) {
    kind = 'response'
    protocol = statusMatch[1] ?? 'HTTP/1.1'
    status = Number(statusMatch[2])
    statusText = (statusMatch[3] ?? '').trim()
  } else if (/^:/.test(firstLine)) {
    // Chrome 对 h2 有时会复制成 :method: GET / :path: /x 的形式
    kind = 'request'
    let index = startIndex
    while (index < lines.length && /^:/.test((lines[index] ?? '').trim())) {
      const line = (lines[index] ?? '').trim()
      const colon = line.indexOf(':', 1)
      const name = line.slice(1, colon).trim().toLowerCase()
      const value = line.slice(colon + 1).trim()
      if (name === 'method') method = value.toUpperCase()
      else if (name === 'path') path = value
      else if (name === 'authority') headers.push({ name: 'host', value })
      else if (name === 'scheme') headers.push({ name: 'x-scheme', value })
      index += 1
    }
    if (!method) method = 'GET'
    if (!path) path = '/'
    warnings.push('识别为 HTTP/2 伪头格式，:authority 已转成 host 头')
    startIndex = index - 1
  } else {
    throw new Error('第一行既不是「方法 路径 HTTP/x」也不是「HTTP/x 状态码」，请检查是否粘贴了完整报文')
  }

  // 解析头部，直到空行
  let index = startIndex + 1
  let lastHeader: HeaderPair | null = null
  let bodyStart = -1
  for (; index < lines.length; index += 1) {
    const line = lines[index] ?? ''
    if (!line.trim()) {
      bodyStart = index + 1
      break
    }
    if (/^[ \t]/.test(line) && lastHeader) {
      lastHeader.value += ' ' + line.trim()
      continue
    }
    const colon = line.indexOf(':')
    if (colon === -1) {
      warnings.push('忽略无法解析的头行：「' + line.slice(0, 60) + '」')
      continue
    }
    const pair = { name: line.slice(0, colon).trim(), value: line.slice(colon + 1).trim() }
    headers.push(pair)
    lastHeader = pair
  }
  const body = bodyStart >= 0 ? lines.slice(bodyStart).join('\n').trim() : ''
  if (bodyStart < 0) warnings.push('报文里没有空行分隔，无法确定正文边界，已按「无正文」处理')

  const headerValue = (name: string): string => {
    const found = headers.find((header) => header.name.toLowerCase() === name.toLowerCase())
    return found?.value ?? ''
  }

  const host = headerValue('host') || headerValue(':authority')
  const scheme = headerValue('x-scheme') || (host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https')
  const queryIndex = path.indexOf('?')
  const pathOnly = queryIndex === -1 ? path : path.slice(0, queryIndex)
  const query = parseQueryString(queryIndex === -1 ? '' : path.slice(queryIndex + 1))

  let url = path
  if (kind === 'request' && host) {
    url = scheme + '://' + host + (pathOnly.startsWith('/') ? pathOnly : '/' + pathOnly) + (queryIndex === -1 ? '' : path.slice(queryIndex))
  } else if (kind === 'response') {
    url = ''
  }

  const cookieHeader = headerValue('cookie')
  const cookies = cookieHeader
    ? cookieHeader
        .split(';')
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => {
          const eq = part.indexOf('=')
          return eq === -1 ? { name: part, value: '' } : { name: part.slice(0, eq).trim(), value: part.slice(eq + 1).trim() }
        })
    : []

  // 正文类型
  const contentType = headerValue('content-type').toLowerCase()
  let bodyKind: RawHttp['bodyKind'] = '无'
  let bodyJson: unknown
  const formFields: QueryPair[] = []
  if (body) {
    if (/json/.test(contentType) || (!contentType && /^[[{]/.test(body))) {
      try {
        bodyJson = JSON.parse(body)
        bodyKind = 'JSON'
      } catch {
        bodyKind = looksBinary(body) ? '二进制（已截断展示）' : '文本'
        warnings.push('Content-Type 声明是 JSON，但正文解析失败，按文本展示')
      }
    } else if (/x-www-form-urlencoded/.test(contentType)) {
      bodyKind = '表单'
      formFields.push(...parseQueryString(body))
    } else if (looksBinary(body)) {
      bodyKind = '二进制（已截断展示）'
    } else {
      bodyKind = '文本'
      if (/multipart\/form-data/.test(contentType)) warnings.push('multipart 正文不做字段拆解，仅按文本展示')
    }
  }

  return {
    kind,
    protocol,
    method,
    path,
    url,
    query,
    headers,
    cookies,
    status,
    statusText,
    body,
    bodyKind,
    bodyJson,
    formFields,
    warnings: [...new Set(warnings)],
  }
}

const shellQuote = (value: string): string => "'" + value.replace(/'/g, "'\\''") + "'"

const jsQuote = (value: string): string => JSON.stringify(value)

const skipHeader = new Set(['content-length', 'host', 'connection', 'accept-encoding'])

export function toCurl(raw: RawHttp): string {
  if (raw.kind !== 'request') throw new Error('响应报文不能转成 curl 请求')
  const parts: string[] = ['curl -X ' + raw.method + ' ' + shellQuote(raw.url || raw.path)]
  raw.headers.forEach((header) => {
    if (skipHeader.has(header.name.toLowerCase())) return
    parts.push('  -H ' + shellQuote(header.name + ': ' + header.value))
  })
  if (raw.body) {
    if (raw.bodyKind === '二进制（已截断展示）') parts.push('  --data-binary ' + shellQuote(raw.body))
    else parts.push('  --data-raw ' + shellQuote(raw.body))
  }
  return parts.join(' \\\n')
}

export function toFetch(raw: RawHttp): string {
  if (raw.kind !== 'request') throw new Error('响应报文不能转成 fetch 请求')
  const init: string[] = ['  method: ' + jsQuote(raw.method)]
  const headerEntries = raw.headers.filter((header) => !skipHeader.has(header.name.toLowerCase()))
  if (headerEntries.length) {
    init.push('  headers: {\n' + headerEntries.map((header) => '    ' + jsQuote(header.name) + ': ' + jsQuote(header.value)).join(',\n') + '\n  }')
  }
  if (raw.body) init.push('  body: ' + jsQuote(raw.body))
  return (
    'const response = await fetch(' +
    jsQuote(raw.url || raw.path) +
    ', {\n' +
    init.join(',\n') +
    '\n})\nif (!response.ok) throw new Error("请求失败：" + response.status)\nconst data = await response.json()'
  )
}
