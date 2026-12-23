/**
 * ICS（iCalendar）合并：按 RFC 5545 做最小可行解析。
 * 只关心 VEVENT 的 UID / SUMMARY / DTSTART / DTEND / LOCATION / RRULE / STATUS。
 */

export interface IcsEvent {
  uid: string
  summary: string
  location: string
  description: string
  /** 原始 DTSTART 值，例如 20260101T090000Z */
  startRaw: string
  endRaw: string
  start: string
  end: string
  allDay: boolean
  tzid: string
  rrule: string
  status: string
  /** 来自哪个输入块 */
  source: string
  /** 解析出的时间戳（毫秒），用于排序；解析失败为 NaN */
  startMs: number
}

export interface IcsParseResult {
  events: IcsEvent[]
  warnings: string[]
}

export interface IcsMergeOptions {
  /** 去重策略 */
  dedupe: 'uid' | 'uid-start' | 'none'
  /** 只保留这个日期之后的（YYYY-MM-DD），空表示不过滤 */
  from: string
  /** 只保留这个日期之前的（YYYY-MM-DD），空表示不过滤 */
  to: string
  /** 合并后的日历名 */
  calendarName: string
}

export interface IcsMergeResult {
  ics: string
  events: IcsEvent[]
  total: number
  duplicates: number
  filtered: number
  warnings: string[]
}

/** 展开折行：RFC 5545 用 CRLF + 空格/制表符续行 */
const unfold = (text: string): string[] => {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const rawLines = normalized.split('\n')
  const lines: string[] = []
  for (const line of rawLines) {
    if (/^[ \t]/.test(line) && lines.length) lines[lines.length - 1] += line.slice(1)
    else lines.push(line)
  }
  return lines
}

/** 解析一行 "NAME;PARAM=1:VALUE"，属性名与参数名大写 */
const parseLine = (line: string): { name: string; params: Record<string, string>; value: string } | null => {
  const colonIndex = line.indexOf(':')
  if (colonIndex === -1) return null
  const head = line.slice(0, colonIndex)
  const value = line.slice(colonIndex + 1)
  const parts = head.split(';')
  const name = (parts[0] ?? '').toUpperCase()
  const params: Record<string, string> = {}
  for (const part of parts.slice(1)) {
    const eq = part.indexOf('=')
    if (eq === -1) continue
    params[part.slice(0, eq).toUpperCase()] = part.slice(eq + 1)
  }
  return { name, params, value }
}

const unescapeText = (value: string): string =>
  value.replace(/\\n/gi, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\')

/** 解析 DTSTART / DTEND 值 */
const parseDate = (value: string, params: Record<string, string>): { text: string; allDay: boolean; ms: number; tzid: string } => {
  const tzid = params.TZID ?? ''
  const isDate = params.VALUE === 'DATE' || /^\d{8}$/.test(value)
  const match = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/)
  if (!match) return { text: value, allDay: false, ms: NaN, tzid }
  const [, y, mo, d, hh = '00', mm = '00', ss = '00', z] = match
  const iso = `${y}-${mo}-${d}T${hh}:${mm}:${ss}${z ? 'Z' : ''}`
  const ms = Date.parse(iso)
  const text = isDate ? `${y}-${mo}-${d}` : iso
  return { text, allDay: isDate, ms, tzid }
}

export function parseIcs(text: string, source = '输入'): IcsParseResult {
  const warnings: string[] = []
  if (!text.trim()) throw new Error('内容是空的')
  if (!/BEGIN:VCALENDAR/i.test(text)) warnings.push(source + ' 里没有 BEGIN:VCALENDAR，仍然尝试按事件解析')
  const lines = unfold(text)
  const events: IcsEvent[] = []
  let current: Record<string, { value: string; params: Record<string, string> }> | null = null
  let depth = 0

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue
    if (/^BEGIN:VEVENT$/i.test(trimmed)) {
      current = {}
      depth += 1
      continue
    }
    if (/^END:VEVENT$/i.test(trimmed)) {
      if (current) {
        const start = current.DTSTART
        const end = current.DTEND
        const startParsed = start ? parseDate(start.value, start.params) : { text: '', allDay: false, ms: NaN, tzid: '' }
        const endParsed = end ? parseDate(end.value, end.params) : { text: '', allDay: false, ms: NaN, tzid: '' }
        const uid = current.UID ? unescapeText(current.UID.value) : ''
        if (!uid) warnings.push('有一个事件缺少 UID，去重时会按「摘要 + 开始时间」处理')
        events.push({
          uid: uid || 'no-uid-' + events.length,
          summary: current.SUMMARY ? unescapeText(current.SUMMARY.value) : '(无标题)',
          location: current.LOCATION ? unescapeText(current.LOCATION.value) : '',
          description: current.DESCRIPTION ? unescapeText(current.DESCRIPTION.value) : '',
          startRaw: start?.value ?? '',
          endRaw: end?.value ?? '',
          start: startParsed.text,
          end: endParsed.text,
          allDay: startParsed.allDay,
          tzid: startParsed.tzid,
          rrule: current.RRULE?.value ?? '',
          status: current.STATUS?.value ?? '',
          source,
          startMs: startParsed.ms,
        })
        if (start?.params.TZID) warnings.push('事件使用了 TZID=' + start.params.TZID + '，本地解析按字面时间处理，不做时区偏移')
      }
      current = null
      depth = Math.max(0, depth - 1)
      continue
    }
    if (!current) continue
    const parsed = parseLine(trimmed)
    if (!parsed) continue
    if (['DTSTART', 'DTEND', 'SUMMARY', 'UID', 'LOCATION', 'DESCRIPTION', 'RRULE', 'STATUS'].includes(parsed.name)) {
      current[parsed.name] = { value: parsed.value, params: parsed.params }
    }
  }
  if (depth > 0) warnings.push('存在没有 END:VEVENT 的事件，已忽略')
  return { events, warnings }
}

const dayStart = (date: string): number => {
  const ms = Date.parse(date + 'T00:00:00')
  return Number.isNaN(ms) ? NaN : ms
}

export function mergeIcs(inputs: { name: string; text: string }[], options: IcsMergeOptions): IcsMergeResult {
  const warnings: string[] = []
  let events: IcsEvent[] = []
  inputs.forEach((input) => {
    const parsed = parseIcs(input.text, input.name)
    warnings.push(...parsed.warnings)
    events.push(...parsed.events)
  })
  const total = events.length
  if (!total) throw new Error('没有解析到任何 VEVENT，请确认文件里含 BEGIN:VEVENT')

  // 去重
  let duplicates = 0
  if (options.dedupe !== 'none') {
    const seen = new Set<string>()
    const kept: IcsEvent[] = []
    for (const event of events) {
      const key = options.dedupe === 'uid' ? event.uid : event.uid + '@' + event.startRaw
      if (seen.has(key)) {
        duplicates += 1
        continue
      }
      seen.add(key)
      kept.push(event)
    }
    events = kept
  }

  // 日期过滤
  const fromMs = options.from ? dayStart(options.from) : NaN
  const toMs = options.to ? dayStart(options.to) + 24 * 60 * 60 * 1000 : NaN
  let filtered = 0
  if (!Number.isNaN(fromMs) || !Number.isNaN(toMs)) {
    events = events.filter((event) => {
      if (Number.isNaN(event.startMs)) {
        filtered += 1
        return false
      }
      if (!Number.isNaN(fromMs) && event.startMs < fromMs) {
        filtered += 1
        return false
      }
      if (!Number.isNaN(toMs) && event.startMs >= toMs) {
        filtered += 1
        return false
      }
      return true
    })
  }

  events.sort((a, b) => {
    const am = Number.isNaN(a.startMs) ? Number.MAX_SAFE_INTEGER : a.startMs
    const bm = Number.isNaN(b.startMs) ? Number.MAX_SAFE_INTEGER : b.startMs
    return am - bm || a.summary.localeCompare(b.summary)
  })

  if (!events.length) throw new Error('去重和日期过滤之后没有剩下事件')

  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
  const outLines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ToolHub//ICS Merge//CN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:' + (options.calendarName.trim() || 'Merged Calendar'),
  ]
  events.forEach((event, index) => {
    const uid = event.uid.startsWith('no-uid-') ? 'merged-' + index + '@toolhub' : event.uid
    outLines.push('BEGIN:VEVENT')
    outLines.push('UID:' + uid.replace(/\n/g, ' '))
    outLines.push('DTSTAMP:' + stamp)
    if (event.startRaw) outLines.push('DTSTART' + (event.allDay ? ';VALUE=DATE' : '') + ':' + event.startRaw)
    if (event.endRaw) outLines.push('DTEND' + (event.allDay ? ';VALUE=DATE' : '') + ':' + event.endRaw)
    outLines.push('SUMMARY:' + event.summary.replace(/\n/g, '\\n'))
    if (event.location) outLines.push('LOCATION:' + event.location.replace(/\n/g, '\\n'))
    if (event.description) outLines.push('DESCRIPTION:' + event.description.replace(/\n/g, '\\n'))
    if (event.rrule) outLines.push('RRULE:' + event.rrule)
    if (event.status) outLines.push('STATUS:' + event.status)
    outLines.push('END:VEVENT')
  })
  outLines.push('END:VCALENDAR')

  return {
    ics: outLines.join('\r\n') + '\r\n',
    events,
    total,
    duplicates,
    filtered,
    warnings: [...new Set(warnings)],
  }
}

export function eventsToCsv(events: IcsEvent[]): string {
  const escape = (value: string) => '"' + value.replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"'
  const rows = [['开始', '结束', '标题', '地点', '重复规则', '状态', 'UID', '来源'].map(escape).join(',')]
  events.forEach((event) => {
    rows.push([event.start, event.end, event.summary, event.location, event.rrule, event.status, event.uid, event.source].map(escape).join(','))
  })
  return '\ufeff' + rows.join('\r\n') + '\r\n'
}
