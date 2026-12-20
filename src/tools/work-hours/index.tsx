import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const parseTime = (text: string): number | null => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim())
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return null
  return hour * 60 + minute
}

const toHours = (minutes: number) => {
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  return `${h} 小时 ${String(m).padStart(2, '0')} 分`
}

export default function WorkHoursTool() {
  const [start, setStart] = useState('09:00')
  const [end, setEnd] = useState('18:30')
  const [lunch, setLunch] = useState('60')
  const [standard, setStandard] = useState('8')
  const [rate, setRate] = useState('1.5')
  const [hourly, setHourly] = useState('60')
  const [weekend, setWeekend] = useState<'off' | 'on'>('off')
  const toast = useToast()

  const result = useMemo(() => {
    const from = parseTime(start)
    const to = parseTime(end)
    if (from === null || to === null) return { ok: false as const, error: '时间格式需为 HH:MM' }
    let span = to - from
    if (span <= 0) span += 1440
    const breakMinutes = Math.max(0, Number(lunch) || 0)
    const worked = Math.max(0, span - breakMinutes)
    const stdMinutes = Math.max(0, (Number(standard) || 8) * 60)
    const overtime = Math.max(0, worked - stdMinutes)
    const multiplier = Math.max(1, Number(rate) || 1.5)
    const pay = (overtime / 60) * (Number(hourly) || 0) * (weekend === 'on' ? Math.max(multiplier, 2) : multiplier)
    return { ok: true as const, span, worked, overtime, regular: Math.min(worked, stdMinutes), pay, multiplier, breakMinutes }
  }, [start, end, lunch, standard, rate, hourly, weekend])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`上班 ${start} — 下班 ${end}`)
    lines.push(`在岗 ${toHours(result.span)}，扣除休息 ${result.breakMinutes} 分钟`)
    lines.push(`实际工时 ${toHours(result.worked)}（${(result.worked / 60).toFixed(2)} 小时）`)
    lines.push(`正常工时 ${toHours(result.regular)}，加班 ${toHours(result.overtime)}`)
    lines.push(`加班倍率 ${result.multiplier} 倍${weekend === 'on' ? '（按休息日最低 2 倍计）' : ''}`)
    lines.push(`当日加班费 ${result.pay.toFixed(2)} 元`)
    return lines.join('\n')
  }, [result, start, end, weekend])

  return (
    <ToolLayout
      title="工时与加班计算"
      description="按上下班时间与午休时长算当日实际工时，超出标准工时的部分按倍率折算加班费。跨零点排班（如 22:00–06:00）也能算。"
    >
      <Panel title="考勤">
        <div className="grid2">
          <Field label="上班时间">
            <Input value={start} onChange={setStart} type="time" ariaLabel="上班时间" />
          </Field>
          <Field label="下班时间">
            <Input value={end} onChange={setEnd} type="time" ariaLabel="下班时间" />
          </Field>
          <Field label="休息时长（分钟）">
            <Input value={lunch} onChange={setLunch} type="number" min={0} ariaLabel="休息分钟" />
          </Field>
          <Field label="标准工时（小时）">
            <Input value={standard} onChange={setStandard} type="number" min={1} step={0.5} ariaLabel="标准工时" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      <Panel title="加班费">
        <div className="grid2">
          <Field label="时薪（元）">
            <Input value={hourly} onChange={setHourly} type="number" min={0} ariaLabel="时薪" />
          </Field>
          <Field label="加班倍率">
            <Segmented
              value={rate}
              onChange={setRate}
              options={[
                { value: '1.5', label: '1.5 倍' },
                { value: '2', label: '2 倍' },
                { value: '3', label: '3 倍' },
              ]}
            />
          </Field>
          <Field label="休息日加班">
            <Segmented
              value={weekend}
              onChange={value => setWeekend(value as 'off' | 'on')}
              options={[
                { value: 'off', label: '工作日' },
                { value: 'on', label: '休息日' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">工时 {toHours(result.worked)}</span>
            <span className="chip mono">加班 {toHours(result.overtime)}</span>
            <span className="chip mono">加班费 {result.pay.toFixed(2)} 元</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>在岗时长</td><td className="mono">{toHours(result.span)}</td></tr>
              <tr><td>正常工时</td><td className="mono">{toHours(result.regular)}</td></tr>
              <tr><td>加班时长</td><td className="mono">{toHours(result.overtime)}</td></tr>
              <tr><td>加班费</td><td className="mono">{result.pay.toFixed(2)} 元</td></tr>
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="文本报告"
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
        <ResultBox value={text} rows={10} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>中国劳动法口径：工作日加班不低于 1.5 倍，休息日不低于 2 倍，法定节假日不低于 3 倍。</li>
          <li>这里按「时薪 × 加班小时 × 倍率」粗算，未计入月计薪天数 21.75 的换算与个税。</li>
          <li>下班早于上班时间时按跨零点处理，会自动加 24 小时。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
