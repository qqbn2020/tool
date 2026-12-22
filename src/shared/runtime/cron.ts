/** 轻量 Cron 解析：支持 5 段（分 时 日 月 周），数字、*、逗号、区间、步长，以及常用别名 @daily 等 */

const ALIASES: Record<string, string> = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
}

const MONTH_NAMES = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const DAY_NAMES = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

function expandField(raw: string, min: number, max: number, names?: string[]): number[] {
  const values = new Set<number>()
  for (const part of raw.split(',')) {
    const token = part.trim().toLowerCase()
    if (!token) throw new Error('表达式里有空的字段')
    const [rangePart, stepPart] = token.split('/')
    const step = stepPart ? Number(stepPart) : 1
    if (!Number.isInteger(step) || step <= 0) throw new Error(`步长不合法：${token}`)

    let start = min
    let end = max
    if (rangePart !== '*') {
      const [a, b] = rangePart.split('-')
      const toNum = (s: string) => {
        const idx = names?.indexOf(s) ?? -1
        if (idx >= 0) return idx === 0 && max === 12 ? 1 : idx === 0 && max === 6 ? 0 : idx
        const n = Number(s)
        if (!Number.isInteger(n)) throw new Error(`无法识别的取值：${s}`)
        return n
      }
      start = toNum(a)
      end = b === undefined ? (stepPart ? max : start) : toNum(b)
    }
    if (start < min || end > max || start > end) throw new Error(`取值超出范围 ${min}-${max}：${token}`)
    for (let v = start; v <= end; v += step) values.add(v)
  }
  return [...values].sort((a, b) => a - b)
}

export interface ParsedCron {
  minutes: number[]
  hours: number[]
  days: number[]
  months: number[]
  weekdays: number[]
  domRestricted: boolean
  dowRestricted: boolean
}

export function parseCron(expr: string): ParsedCron {
  const raw = expr.trim().toLowerCase()
  const normalized = ALIASES[raw] ?? raw
  const parts = normalized.split(/\s+/)
  if (parts.length !== 5) throw new Error(`需要 5 段（分 时 日 月 周），当前是 ${parts.length} 段`)
  return {
    minutes: expandField(parts[0], 0, 59),
    hours: expandField(parts[1], 0, 23),
    days: expandField(parts[2], 1, 31),
    months: expandField(parts[3], 1, 12, MONTH_NAMES),
    weekdays: expandField(parts[4].replace(/7/g, '0'), 0, 6, DAY_NAMES),
    domRestricted: parts[2] !== '*',
    dowRestricted: parts[4] !== '*',
  }
}

/** 计算未来 count 次触发时间（分钟粒度），from 默认当前时间 */
export function nextRuns(parsed: ParsedCron, count = 10, from = new Date()): Date[] {
  const out: Date[] = []
  const cursor = new Date(from.getTime())
  cursor.setSeconds(0, 0)
  cursor.setMinutes(cursor.getMinutes() + 1)
  const limit = 366 * 4 * 24 * 60
  for (let i = 0; i < limit && out.length < count; i++) {
    const month = cursor.getMonth() + 1
    const dom = cursor.getDate()
    const dow = cursor.getDay()
    const dayOk = parsed.domRestricted && parsed.dowRestricted
      ? parsed.days.includes(dom) || parsed.weekdays.includes(dow)
      : parsed.days.includes(dom) && parsed.weekdays.includes(dow)
    if (
      dayOk &&
      parsed.months.includes(month) &&
      parsed.hours.includes(cursor.getHours()) &&
      parsed.minutes.includes(cursor.getMinutes())
    ) {
      out.push(new Date(cursor.getTime()))
    }
    cursor.setMinutes(cursor.getMinutes() + 1)
  }
  return out
}
