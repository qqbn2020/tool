/**
 * MySQL 慢查询日志聚合（pt-query-digest 风格的轻量版）。
 * 只解析文本，不连数据库；把相似 SQL 归并成「指纹」后统计耗时占比。
 */

export interface SlowEntry {
  queryTime: number
  lockTime: number
  rowsSent: number
  rowsExamined: number
  timestamp: string
  user: string
  sql: string
  line: number
}

export interface DigestRow {
  fingerprint: string
  sample: string
  count: number
  totalTime: number
  avgTime: number
  maxTime: number
  p95: number
  totalRowsExamined: number
  avgRowsExamined: number
  rowsExaminedPerSent: number
  timeRatio: number
  flags: string[]
}

export interface SlowlogResult {
  rows: DigestRow[]
  totalQueries: number
  totalTime: number
  parsedEntries: number
  skippedLines: number
  maxTime: number
  warnings: string[]
}

const LIMIT_ENTRIES = 5000
const LIMIT_BYTES = 5 * 1024 * 1024

/** 把 SQL 归一成指纹：去掉字面量差异 */
export function fingerprintSql(sql: string): string {
  let out = sql
  // 字符串字面量
  out = out.replace(/'(?:[^'\\]|\\.|'')*'/g, '?')
  out = out.replace(/"(?:[^"\\]|\\.|"")*"/g, '?')
  // 数字
  out = out.replace(/\b\d+(?:\.\d+)?\b/g, '?')
  // IN (...) / VALUES (...) 里的列表压成一个 ?
  out = out.replace(/\bIN\s*\(\s*\?(?:\s*,\s*\?)*\s*\)/gi, 'IN (?)')
  out = out.replace(/\bVALUES\s*\(\s*\?(?:\s*,\s*\?)*\s*\)/gi, 'VALUES (?)')
  // 空白与大小写
  out = out.replace(/\s+/g, ' ').trim().toLowerCase()
  return out
}

const num = (value: string | undefined): number => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function parseSlowLog(input: string): { entries: SlowEntry[]; skipped: number; warnings: string[] } {
  if (new TextEncoder().encode(input).length > LIMIT_BYTES) throw new Error('日志超过 5MB，请先用 head / split 切割')
  const lines = input.replace(/\r\n/g, '\n').split('\n')
  const entries: SlowEntry[] = []
  const warnings: string[] = []
  let skipped = 0

  let current: Partial<SlowEntry> | null = null
  let sqlLines: string[] = []

  const flush = (atLine: number) => {
    if (!current) return
    const sql = sqlLines.join(' ').replace(/\s+/g, ' ').trim().replace(/;\s*$/, '')
    if (sql) {
      entries.push({
        queryTime: current.queryTime ?? 0,
        lockTime: current.lockTime ?? 0,
        rowsSent: current.rowsSent ?? 0,
        rowsExamined: current.rowsExamined ?? 0,
        timestamp: current.timestamp ?? '',
        user: current.user ?? '',
        sql,
        line: current.line ?? atLine,
      })
    }
    current = null
    sqlLines = []
  }

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim()
    const lineNo = index + 1
    if (!line) return
    if (/^#\s*Time:/i.test(line)) {
      flush(lineNo)
      current = { timestamp: line.replace(/^#\s*Time:\s*/i, ''), line: lineNo }
      return
    }
    if (/^#\s*User@Host:/i.test(line)) {
      if (!current) current = { line: lineNo }
      const match = line.match(/#\s*User@Host:\s*([^\s[]+)/)
      current.user = match?.[1] ?? ''
      return
    }
    if (/^#\s*Query_time:/i.test(line)) {
      if (!current) current = { line: lineNo }
      const qt = line.match(/Query_time:\s*([\d.]+)/i)
      const lt = line.match(/Lock_time:\s*([\d.]+)/i)
      const rs = line.match(/Rows_sent:\s*(\d+)/i)
      const re = line.match(/Rows_examined:\s*(\d+)/i)
      current.queryTime = num(qt?.[1])
      current.lockTime = num(lt?.[1])
      current.rowsSent = num(rs?.[1])
      current.rowsExamined = num(re?.[1])
      return
    }
    if (/^#/.test(line)) return
    if (/^SET\s+timestamp\s*=/i.test(line)) return
    if (/^use\s+[`\w]+;?$/i.test(line)) return

    if (!current) {
      current = { line: lineNo }
      warnings.push('第 ' + lineNo + ' 行开始有 SQL 但没有 Query_time 头部，已按 0 秒处理')
    }
    sqlLines.push(line)
    if (/;\s*$/.test(line) || sqlLines.length > 200) {
      flush(lineNo)
    }
  })
  flush(lines.length)

  if (entries.length > LIMIT_ENTRIES) {
    warnings.push('条目超过 ' + LIMIT_ENTRIES + '，只统计前 ' + LIMIT_ENTRIES + ' 条')
    entries.length = LIMIT_ENTRIES
  }
  entries.forEach((entry) => {
    if (!entry.queryTime) skipped += 1
  })
  if (!entries.length) throw new Error('没有解析到任何慢查询条目，请确认粘贴的是 MySQL 慢日志文本')
  return { entries, skipped, warnings }
}

const percentile = (values: number[], p: number): number => {
  if (!values.length) return 0
  const sorted = values.slice().sort((a, b) => a - b)
  const rank = Math.ceil((p / 100) * sorted.length) - 1
  return sorted[Math.max(0, Math.min(sorted.length - 1, rank))] as number
}

export function digestSlowLog(input: string): SlowlogResult {
  const { entries, skipped, warnings } = parseSlowLog(input)
  const groups = new Map<string, SlowEntry[]>()
  entries.forEach((entry) => {
    const key = fingerprintSql(entry.sql)
    const list = groups.get(key)
    if (list) list.push(entry)
    else groups.set(key, [entry])
  })

  const totalTime = entries.reduce((sum, entry) => sum + entry.queryTime, 0)
  const maxTime = entries.reduce((max, entry) => Math.max(max, entry.queryTime), 0)

  const rows: DigestRow[] = []
  groups.forEach((list, fingerprint) => {
    const times = list.map((entry) => entry.queryTime)
    const groupTime = times.reduce((sum, value) => sum + value, 0)
    const totalExamined = list.reduce((sum, entry) => sum + entry.rowsExamined, 0)
    const totalSent = list.reduce((sum, entry) => sum + entry.rowsSent, 0)
    const worst = list.reduce((best, entry) => (entry.queryTime > best.queryTime ? entry : best), list[0] as SlowEntry)
    const flags: string[] = []
    if (groupTime / (totalTime || 1) >= 0.2) flags.push('耗时大户')
    if (list.length >= 10) flags.push('高频')
    if (totalSent > 0 && totalExamined / totalSent >= 1000) flags.push('疑似全表扫描')
    if (list.some((entry) => entry.rowsExamined >= 100000)) flags.push('单次扫描 10 万行以上')
    if (/^(select|update|delete)/.test(fingerprint) && /where \?|where 1=1/.test(fingerprint)) flags.push('条件可能失效')
    rows.push({
      fingerprint,
      sample: worst.sql,
      count: list.length,
      totalTime: Number(groupTime.toFixed(6)),
      avgTime: Number((groupTime / list.length).toFixed(6)),
      maxTime: Number(Math.max(...times).toFixed(6)),
      p95: Number(percentile(times, 95).toFixed(6)),
      totalRowsExamined: totalExamined,
      avgRowsExamined: Math.round(totalExamined / list.length),
      rowsExaminedPerSent: totalSent ? Number((totalExamined / totalSent).toFixed(1)) : 0,
      timeRatio: Number(((groupTime / (totalTime || 1)) * 100).toFixed(2)),
      flags,
    })
  })

  rows.sort((a, b) => b.totalTime - a.totalTime || b.count - a.count)
  if (skipped) warnings.push(skipped + ' 条缺少 Query_time，时间按 0 计')
  return {
    rows,
    totalQueries: entries.length,
    totalTime: Number(totalTime.toFixed(6)),
    parsedEntries: entries.length,
    skippedLines: skipped,
    maxTime: Number(maxTime.toFixed(6)),
    warnings: [...new Set(warnings)],
  }
}

export function digestToCsv(rows: DigestRow[]): string {
  const escape = (value: string | number) => '"' + String(value).replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"'
  const header = ['次数', '总耗时(s)', '平均耗时(s)', '最慢(s)', 'P95(s)', '耗时占比(%)', '平均扫描行', '扫描/返回', '标记', 'SQL 示例']
  const lines = [header.map(escape).join(',')]
  rows.forEach((row) => {
    lines.push(
      [
        row.count,
        row.totalTime,
        row.avgTime,
        row.maxTime,
        row.p95,
        row.timeRatio,
        row.avgRowsExamined,
        row.rowsExaminedPerSent,
        row.flags.join('/'),
        row.sample,
      ]
        .map(escape)
        .join(','),
    )
  })
  return '\ufeff' + lines.join('\r\n') + '\r\n'
}
