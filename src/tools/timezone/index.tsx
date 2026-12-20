import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select } from '../../shared/components/Controls'
import styles from './timezone.module.css'

interface ZoneItem {
  city: string
  zone: string
}

const ZONES: ZoneItem[] = [
  { city: '北京', zone: 'Asia/Shanghai' },
  { city: '香港', zone: 'Asia/Hong_Kong' },
  { city: '东京', zone: 'Asia/Tokyo' },
  { city: '首尔', zone: 'Asia/Seoul' },
  { city: '新加坡', zone: 'Asia/Singapore' },
  { city: '曼谷', zone: 'Asia/Bangkok' },
  { city: '迪拜', zone: 'Asia/Dubai' },
  { city: '莫斯科', zone: 'Europe/Moscow' },
  { city: '柏林', zone: 'Europe/Berlin' },
  { city: '巴黎', zone: 'Europe/Paris' },
  { city: '伦敦', zone: 'Europe/London' },
  { city: '纽约', zone: 'America/New_York' },
  { city: '芝加哥', zone: 'America/Chicago' },
  { city: '洛杉矶', zone: 'America/Los_Angeles' },
  { city: '圣保罗', zone: 'America/Sao_Paulo' },
  { city: '悉尼', zone: 'Australia/Sydney' },
  { city: '奥克兰', zone: 'Pacific/Auckland' },
  { city: 'UTC', zone: 'UTC' },
]

const TIME_ZONES = Array.from(new Set(ZONES.map((item) => item.zone))).map((zone) => ({
  value: zone,
  label: `${ZONES.find((item) => item.zone === zone)?.city ?? zone}（${zone}）`,
}))

function partsInZone(date: Date, zone: string): Record<string, number> {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const map: Record<string, number> = {}
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') map[part.type] = Number(part.value)
  }
  map.hour = map.hour % 24
  return map
}

/** 指定时区在某一时刻相对 UTC 的偏移（分钟） */
function offsetMinutes(zone: string, date: Date): number {
  if (zone === 'UTC') return 0
  const parts = partsInZone(date, zone)
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
  const base = Math.floor(date.getTime() / 1000) * 1000
  return Math.round((asUtc - base) / 60000)
}

/** 把「某时区的当地时间」换算成 UTC 时刻 */
function zonedToUtc(year: number, month: number, day: number, hour: number, minute: number, zone: string): Date {
  const base = Date.UTC(year, month - 1, day, hour, minute, 0)
  let guess = base
  for (let index = 0; index < 3; index++) {
    guess = base - offsetMinutes(zone, new Date(guess)) * 60000
  }
  return new Date(guess)
}

function offsetLabel(minutes: number): string {
  const sign = minutes >= 0 ? '+' : '-'
  const abs = Math.abs(minutes)
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function todayISO(): string {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

const dayKey = (date: Date, zone: string): number => {
  const parts = partsInZone(date, zone)
  return Math.round(Date.UTC(parts.year, parts.month - 1, parts.day) / 86400000)
}

export default function TimezoneTool() {
  const [dateValue, setDateValue] = useState(todayISO())
  const [timeValue, setTimeValue] = useState('10:00')
  const [sourceZone, setSourceZone] = useState('Asia/Shanghai')

  const result = useMemo(() => {
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue)
    const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(timeValue.trim())
    if (!dateMatch || !timeMatch) return null
    const [, year, month, day] = dateMatch.map(Number)
    const [, hour, minute] = timeMatch.map(Number)
    if (hour > 23 || minute > 59) return null

    const instant = zonedToUtc(year, month, day, hour, minute, sourceZone)
    const sourceDay = dayKey(instant, sourceZone)

    const rows = ZONES.map((item) => {
      const parts = partsInZone(instant, item.zone)
      const diff = dayKey(instant, item.zone) - sourceDay
      return {
        city: item.city,
        zone: item.zone,
        date: `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`,
        time: `${pad(parts.hour)}:${pad(parts.minute)}`,
        offset: offsetLabel(offsetMinutes(item.zone, instant)),
        weekday: new Intl.DateTimeFormat('zh-CN', { timeZone: item.zone, weekday: 'short' }).format(instant),
        diff,
        isSource: item.zone === sourceZone,
      }
    })

    return { instant, rows }
  }, [dateValue, timeValue, sourceZone])

  return (
    <ToolLayout
      title="时区转换"
      description="约会议、看海外发布时间都能用：输入某地当地时间，一次看到全球主要城市对应的日期和时间"
    >
      <Panel title="时间与来源时区">
        <div className={styles.form}>
          <Field label="日期">
            <Input type="date" value={dateValue} onChange={setDateValue} ariaLabel="日期" />
          </Field>
          <Field label="时间（24 小时制）">
            <Input value={timeValue} onChange={setTimeValue} placeholder="10:00" ariaLabel="时间" />
          </Field>
          <Field label="来源时区">
            <Select value={sourceZone} onChange={setSourceZone} options={TIME_ZONES} ariaLabel="来源时区" />
          </Field>
        </div>
        {!result && <div className={styles.error}>请填写有效的日期与时间（时间格式如 09:30）</div>}
      </Panel>

      {result && (
        <Panel title="各地当地时间" action={<span className="chip">UTC {offsetLabel(0)} 基准</span>}>
          <div className={styles.tableWrap}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>城市</th>
                  <th>时间</th>
                  <th>日期</th>
                  <th>相对日期</th>
                  <th>UTC 偏移</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row) => (
                  <tr key={row.zone} className={row.isSource ? styles.sourceRow : undefined}>
                    <td>
                      {row.city}
                      {row.isSource && <span className={styles.badge}>来源</span>}
                    </td>
                    <td className="mono">
                      {row.time} <span className="faint">{row.weekday}</span>
                    </td>
                    <td className="mono faint">{row.date}</td>
                    <td className={styles.diffCell}>
                      {row.diff === 0 ? '同一天' : row.diff > 0 ? `+${row.diff} 天` : `${row.diff} 天`}
                    </td>
                    <td className="mono">{row.offset}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={styles.note}>
            使用浏览器内置时区数据库计算，已自动处理夏令时（如伦敦、纽约在夏季会多 1 小时）。
          </p>
        </Panel>
      )}
    </ToolLayout>
  )
}
