import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import styles from './workday.module.css'

const DAY_MS = 86400000
const WEEK_NAMES = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

const parseDate = (value: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (!match) return null
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  if (date.getUTCMonth() !== Number(match[2]) - 1) return null
  return date
}

const isoWeek = (date: Date): number => {
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  const dayNumber = target.getUTCDay() || 7
  target.setUTCDate(target.getUTCDate() + 4 - dayNumber)
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1))
  return Math.ceil(((target.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7)
}

const isoWeekYear = (date: Date): number => {
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  const dayNumber = target.getUTCDay() || 7
  target.setUTCDate(target.getUTCDate() + 4 - dayNumber)
  return target.getUTCFullYear()
}

const dayOfYear = (date: Date): number =>
  Math.floor((date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 1)) / DAY_MS) + 1

const daysInYear = (year: number): number =>
  Math.floor((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / DAY_MS)

const today = (): string => {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export default function WorkdayTool() {
  const [start, setStart] = useState(today())
  const [end, setEnd] = useState(today())
  const [holidays, setHolidays] = useState('')

  const { rows, error } = useMemo(() => {
    const startDate = parseDate(start)
    if (!startDate) return { rows: [] as [string, string][], error: '开始日期格式需为 YYYY-MM-DD' }
    const endDate = parseDate(end) ?? startDate
    const holidaySet = new Set<string>()
    for (const raw of holidays.split(/[,，\s]+/)) {
      if (!raw) continue
      const parsed = parseDate(raw)
      if (!parsed) return { rows: [], error: `休假日「${raw}」格式不对，需 YYYY-MM-DD` }
      holidaySet.add(raw.trim())
    }

    const from = startDate <= endDate ? startDate : endDate
    const to = startDate <= endDate ? endDate : startDate
    let workdays = 0
    let weekend = 0
    let holidayHits = 0
    const totalDays = Math.round((to.getTime() - from.getTime()) / DAY_MS) + 1
    for (let index = 0; index < totalDays; index++) {
      const date = new Date(from.getTime() + index * DAY_MS)
      const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
      const isWeekend = date.getUTCDay() === 0 || date.getUTCDay() === 6
      if (isWeekend) weekend += 1
      if (isWeekend || holidaySet.has(key)) {
        if (holidaySet.has(key) && !isWeekend) holidayHits += 1
      } else {
        workdays += 1
      }
    }

    const yearDays = daysInYear(startDate.getUTCFullYear())
    const passed = dayOfYear(startDate)
    const formatDate = (date: Date) =>
      `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`

    return {
      error: '',
      rows: [
        ['起始日期', `${formatDate(startDate)}（${WEEK_NAMES[startDate.getUTCDay()]}）`],
        ['结束日期', `${formatDate(endDate)}（${WEEK_NAMES[endDate.getUTCDay()]}）`],
        ['自然日总数（含首尾）', `${totalDays} 天`],
        ['工作日', `${workdays} 天`],
        ['周末', `${weekend} 天`],
        ['额外休假日命中', `${holidayHits} 天`],
        ['跨越周数（自然周）', `${Math.ceil(totalDays / 7)} 周`],
        ['起始 ISO 周', `${isoWeekYear(startDate)}-W${String(isoWeek(startDate)).padStart(2, '0')}`],
        ['结束 ISO 周', `${isoWeekYear(endDate)}-W${String(isoWeek(endDate)).padStart(2, '0')}`],
        ['起始日是年内第几天', `${passed} / ${yearDays}`],
        ['起始日年内剩余', `${yearDays - passed} 天`],
        ['起始日年内进度', `${((passed / yearDays) * 100).toFixed(1)}%`],
      ] as [string, string][],
    }
  }, [start, end, holidays])

  return (
    <ToolLayout title="工作日与周数" description="跨日期算工作日、周末与 ISO 周数，节假日可自行补录">
      <Panel title="日期区间">
        <div className={styles.fields}>
          <Field label="开始日期">
            <Input value={start} onChange={setStart} type="date" ariaLabel="开始日期" />
          </Field>
          <Field label="结束日期">
            <Input value={end} onChange={setEnd} type="date" ariaLabel="结束日期" />
          </Field>
          <Field label="额外休假日（可选，逗号分隔）" hint="如 2027-01-01, 2027-02-17">
            <Input value={holidays} onChange={setHolidays} placeholder="2027-01-01, 2027-02-17" ariaLabel="额外休假日" />
          </Field>
        </div>
      </Panel>

      <Panel title="计算结果">
        {error ? (
          <div className={styles.error}>{error}</div>
        ) : (
          <div className={styles.rows}>
            {rows.map(([label, value]) => (
              <div key={label} className={styles.row}>
                <span className={styles.label}>{label}</span>
                <span className={styles.value}>{value}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
