import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const MONTHS = ['1 月', '2 月', '3 月', '4 月', '5 月', '6 月', '7 月', '8 月', '9 月', '10 月', '11 月', '12 月']

const isLeap = (year: number): boolean => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0

const daysInMonth = (year: number, month: number): number => new Date(Date.UTC(year, month, 0)).getUTCDate()

const isoWeek = (year: number, month: number, day: number) => {
  const date = new Date(Date.UTC(year, month - 1, day))
  const dayNum = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum)
  const isoYear = date.getUTCFullYear()
  const yearStart = Date.UTC(isoYear, 0, 1)
  const week = Math.ceil(((date.getTime() - yearStart) / 86400000 + 1) / 7)
  return { week, isoYear }
}

const isoWeeksInYear = (year: number): number => isoWeek(year, 12, 28).week

interface CalendarRow {
  label: string
  days: number
  first: string
  firstIndex: number
}

interface WeekResult {
  error: string
  rows?: [string, string][]
  calendar?: CalendarRow[]
  year?: number
}

const today = (): string => {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export default function IsoWeekTool() {
  const [raw, setRaw] = useState(today())

  const out = useMemo<WeekResult>(() => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw)
    if (!match) return { error: '请选择日期' }
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return { error: '这个日期不存在（比如 2 月 30 日）' }
    const date = new Date(Date.UTC(year, month - 1, day))
    const dayOfYear = Math.floor((date.getTime() - Date.UTC(year, 0, 1)) / 86400000) + 1
    const total = isLeap(year) ? 366 : 365
    const { week, isoYear } = isoWeek(year, month, day)
    const monthDays = daysInMonth(year, month)
    const calendar = MONTHS.map((label, index) => {
      const days = daysInMonth(year, index + 1)
      const first = new Date(Date.UTC(year, index, 1)).getUTCDay()
      return { label, days, first: WEEKDAYS[first], firstIndex: first }
    })
    return {
      error: '',
      rows: [
        ['日期', `${year} 年 ${month} 月 ${day} 日`],
        ['星期', WEEKDAYS[date.getUTCDay()]],
        ['ISO 周数', `${isoYear}-W${String(week).padStart(2, '0')}（第 ${week} 周，周一为一周起点）`],
        ['年内第几天', `${dayOfYear} / ${total}`],
        ['距年末', `${total - dayOfYear} 天`],
        ['季度', `第 ${Math.ceil(month / 3)} 季度`],
        ['本月天数', `${monthDays} 天`],
        ['本年是否闰年', isLeap(year) ? '是（366 天，2 月 29 天）' : `否（365 天，2 月 28 天）`],
        ['本年 ISO 周数', `${isoWeeksInYear(year)} 周`],
      ] as [string, string][],
      calendar,
      year,
    }
  }, [raw])

  return (
    <ToolLayout title="ISO 周数与月历" description="ISO 8601 的周从周一开始、第 1 周含 1 月 4 日，所以跨年那天可能属于上一年的最后一周">
      <Panel title="选择日期">
        <Field label="日期" hint="默认今天">
          <Input value={raw} onChange={setRaw} type="date" ariaLabel="日期" />
        </Field>
      </Panel>

      {out.error ? (
        <Panel title="无法计算">
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        </Panel>
      ) : (
        <>
          <Panel title="信息">
            <table className="data-table">
              <tbody>
                {out.rows?.map(([label, value]) => (
                  <tr key={label}>
                    <td style={{ width: 180 }}>{label}</td>
                    <td className="mono">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel title={`${out.year} 年月历概览`}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>月份</th>
                  <th style={{ width: 110 }}>天数</th>
                  <th style={{ width: 140 }}>1 号是</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                {out.calendar?.map((item) => (
                  <tr key={item.label}>
                    <td>{item.label}</td>
                    <td className="mono">{item.days}</td>
                    <td className="mono">{item.first}</td>
                    <td className="faint">{item.days === 31 ? '大月' : item.days === 30 ? '小月' : isLeap(out.year!) ? '闰年 2 月' : '平年 2 月'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="faint" style={{ marginTop: 10 }}>
              闰年规则：能被 4 整除且不能被 100 整除，或能被 400 整除。所以 1900 年不是闰年、2000 年是。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
