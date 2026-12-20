import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

// 高斯复活节算法（公历）
const easter = (year: number) => {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(year, month - 1, day)
}

const addDays = (date: Date, days: number) => {
  const next = new Date(date.getTime())
  next.setDate(next.getDate() + days)
  return next
}

const fmt = (date: Date) => {
  const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()]
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${week}`
}

export default function EasterDateTool() {
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [range, setRange] = useState<'one' | 'ten'>('one')
  const toast = useToast()

  const baseYear = useMemo(() => {
    const value = Number(year)
    return Number.isFinite(value) && value >= 1583 && value <= 4099 ? Math.floor(value) : null
  }, [year])

  const list = useMemo(() => {
    if (baseYear === null) return []
    const years = range === 'one' ? [baseYear] : Array.from({ length: 10 }, (_, index) => baseYear + index)
    return years.map(item => {
      const day = easter(item)
      return {
        year: item,
        easter: day,
        ashWednesday: addDays(day, -46),
        palmSunday: addDays(day, -7),
        maundyThursday: addDays(day, -3),
        goodFriday: addDays(day, -2),
        ascension: addDays(day, 39),
        pentecost: addDays(day, 49),
      }
    })
  }, [baseYear, range])

  const text = useMemo(() => {
    if (baseYear === null) return '请输入 1583–4099 之间的年份（公历复活节算法适用范围）'
    const lines: string[] = []
    for (const item of list) {
      lines.push(`${item.year} 年基督教节日（公历）`)
      lines.push(`  圣灰日     ${fmt(item.ashWednesday)}`)
      lines.push(`  棕枝主日   ${fmt(item.palmSunday)}`)
      lines.push(`  濯足节     ${fmt(item.maundyThursday)}`)
      lines.push(`  耶稣受难日 ${fmt(item.goodFriday)}`)
      lines.push(`  复活节     ${fmt(item.easter)}`)
      lines.push(`  耶稣升天节 ${fmt(item.ascension)}`)
      lines.push(`  五旬节     ${fmt(item.pentecost)}`)
      lines.push('')
    }
    return lines.join('\n')
  }, [list, baseYear])

  return (
    <ToolLayout
      title="复活节与相关节日"
      description="用高斯算法推算某年复活节（3 月 22 日至 4 月 25 日之间），并顺带给出前后相关的七个基督教节日日期，含星期。"
    >
      <Panel title="年份">
        <div className="grid2">
          <Field label="年份">
            <Input value={year} onChange={setYear} type="number" min={1583} max={4099} ariaLabel="年份" />
          </Field>
          <Field label="范围">
            <Segmented
              value={range}
              onChange={value => setRange(value as 'one' | 'ten')}
              options={[
                { value: 'one', label: '当年' },
                { value: 'ten', label: '连续 10 年' },
              ]}
            />
          </Field>
        </div>
        {baseYear !== null && list.length > 0 && (
          <div className="row" style={{ marginTop: 12, gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">复活节 {fmt(list[0].easter)}</span>
            <span className="chip mono">受难日 {fmt(list[0].goodFriday)}</span>
          </div>
        )}
      </Panel>

      {list.length > 0 && (
        <Panel title="节日表">
          <table className="data-table">
            <thead>
              <tr>
                <th>年份</th>
                <th>圣灰日</th>
                <th>受难日</th>
                <th>复活节</th>
                <th>升天节</th>
                <th>五旬节</th>
              </tr>
            </thead>
            <tbody>
              {list.map(item => (
                <tr key={item.year}>
                  <td className="mono">{item.year}</td>
                  <td className="mono">{fmt(item.ashWednesday)}</td>
                  <td className="mono">{fmt(item.goodFriday)}</td>
                  <td className="mono">{fmt(item.easter)}</td>
                  <td className="mono">{fmt(item.ascension)}</td>
                  <td className="mono">{fmt(item.pentecost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="文本"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>复活节是春分后首个满月之后的第一个星期日，算法把天文条件折算成整数运算，结果与天文观测一致。</li>
          <li>东正教使用儒略历，日期通常比公历晚 1–5 周，本工具只算西方教会（公历）。</li>
          <li>圣灰日为复活节前 46 天，升天节为后 39 天，五旬节为后 49 天。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
