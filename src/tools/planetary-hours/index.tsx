import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

// 迦勒底顺序：土星 木星 火星 太阳 金星 水星 月亮
const RULERS = ['土星', '木星', '火星', '太阳', '金星', '水星', '月亮']
// 星期对应的日主星（周日=太阳）
const WEEKDAY_RULER = [3, 6, 2, 5, 1, 4, 0]

const parseTime = (text: string): number | null => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim())
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return null
  return hour * 60 + minute
}

const format = (minutes: number) => {
  const wrapped = ((minutes % 1440) + 1440) % 1440
  const h = Math.floor(wrapped / 60)
  const m = Math.floor(wrapped % 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export default function PlanetaryHoursTool() {
  const [date, setDate] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  })
  const [sunrise, setSunrise] = useState('06:10')
  const [sunset, setSunset] = useState('18:20')
  const [rows, setRows] = useState('12')
  const toast = useToast()

  const result = useMemo(() => {
    const rise = parseTime(sunrise)
    const set = parseTime(sunset)
    if (rise === null || set === null) return { ok: false as const, error: '日出与日落需为 HH:MM 格式' }
    if (set <= rise) return { ok: false as const, error: '日落须晚于日出' }

    const dayLength = set - rise
    const nightLength = 1440 - dayLength
    const dayHour = dayLength / 12
    const nightHour = nightLength / 12

    const weekday = new Date(`${date}T12:00:00`).getDay()
    if (Number.isNaN(weekday)) return { ok: false as const, error: '日期格式错误' }

    const startIndex = WEEKDAY_RULER[weekday]
    const rowsCount = Math.max(1, Math.min(24, Number(rows) || 12))

    const list: Array<{ index: number; kind: '昼' | '夜'; ruler: string; start: number; end: number; minutes: number }> = []
    for (let i = 0; i < 12; i++) {
      list.push({
        index: i + 1,
        kind: '昼',
        ruler: RULERS[(startIndex + i) % 7],
        start: rise + i * dayHour,
        end: rise + (i + 1) * dayHour,
        minutes: dayHour,
      })
    }
    for (let i = 0; i < 12; i++) {
      list.push({
        index: i + 1,
        kind: '夜',
        ruler: RULERS[(startIndex + 12 + i) % 7],
        start: set + i * nightHour,
        end: set + (i + 1) * nightHour,
        minutes: nightHour,
      })
    }
    const weekendNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    return {
      ok: true as const,
      list: list.slice(0, rowsCount),
      dayHour,
      nightHour,
      dayLength,
      nightLength,
      ruler: RULERS[startIndex],
      weekdayName: weekendNames[weekday],
    }
  }, [date, sunrise, sunset, rows])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`${date}（${result.weekdayName}），日主星：${result.ruler}`)
    lines.push(`白昼 ${formatLength(result.dayLength)}，每小时 ${result.dayHour.toFixed(1)} 分钟`)
    lines.push(`黑夜 ${formatLength(result.nightLength)}，每小时 ${result.nightHour.toFixed(1)} 分钟`)
    lines.push('')
    lines.push('类别  序  主星    起      止      时长')
    for (const item of result.list) {
      lines.push(
        `${item.kind}    ${String(item.index).padStart(2)}  ${item.ruler.padEnd(4)} ${format(item.start)}  ${format(item.end)}  ${Math.round(item.minutes)} 分钟`,
      )
    }
    return lines.join('\n')
  }, [result, date])

  return (
    <ToolLayout
      title="行星时计算"
      description="行星时（Planetary Hours）把白昼与黑夜各十二等分，每段由一颗星主管；因为昼夜长度随季节变化，同一「时」在夏天与冬天并不等长。输入日期与当地日出日落即可得到全天 24 段的起止与主星。"
    >
      <Panel title="时间">
        <div className="grid2">
          <Field label="日期">
            <Input value={date} onChange={setDate} type="date" ariaLabel="日期" />
          </Field>
          <Field label="显示段数">
            <Segmented
              value={rows}
              onChange={setRows}
              options={[
                { value: '12', label: '仅白昼' },
                { value: '24', label: '白昼+黑夜' },
              ]}
            />
          </Field>
          <Field label="日出">
            <Input value={sunrise} onChange={setSunrise} type="time" ariaLabel="日出" />
          </Field>
          <Field label="日落">
            <Input value={sunset} onChange={setSunset} type="time" ariaLabel="日落" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
        {result.ok && (
          <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap' }}>
            <span className="chip chip-ok">{result.weekdayName} · 日主星 {result.ruler}</span>
            <span className="chip mono">昼 {result.dayHour.toFixed(1)} 分钟/时</span>
            <span className="chip mono">夜 {result.nightHour.toFixed(1)} 分钟/时</span>
          </div>
        )}
      </Panel>

      {result.ok && (
        <Panel title="行星时表">
          <table className="data-table">
            <thead>
              <tr>
                <th>类别</th>
                <th>序</th>
                <th>主星</th>
                <th>起</th>
                <th>止</th>
                <th>时长</th>
              </tr>
            </thead>
            <tbody>
              {result.list.map((item, index) => (
                <tr key={`${item.kind}-${item.index}-${index}`}>
                  <td>{item.kind}</td>
                  <td className="mono">{item.index}</td>
                  <td>{item.ruler}</td>
                  <td className="mono">{format(item.start)}</td>
                  <td className="mono">{format(item.end)}</td>
                  <td className="mono">{Math.round(item.minutes)} 分</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="纯文本"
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
        <ResultBox value={text} rows={12} />
      </Panel>

      <Panel title="原理">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>主星按迦勒底顺序循环：土星、木星、火星、太阳、金星、水星、月亮。</li>
          <li>每天第一个白昼时由当天的日主星开始，之后顺次取下一颗，昼夜连续循环。</li>
          <li>日出日落请用当地实际时间；高纬度地区夏季白昼极长，行星时会被拉得很长。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}

function formatLength(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  return `${h} 小时 ${m} 分`
}
