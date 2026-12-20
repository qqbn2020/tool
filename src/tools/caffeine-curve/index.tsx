import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select } from '../../shared/components/Controls'

type Drink = { label: string; mg: number }

const DRINKS: Drink[] = [
  { label: '意式浓缩 30ml', mg: 63 },
  { label: '手冲咖啡 240ml', mg: 95 },
  { label: '美式咖啡 350ml', mg: 150 },
  { label: '速溶咖啡 1 条', mg: 60 },
  { label: '拿铁 350ml', mg: 120 },
  { label: '红茶 240ml', mg: 47 },
  { label: '绿茶 240ml', mg: 28 },
  { label: '可乐 330ml', mg: 34 },
  { label: '能量饮料 250ml', mg: 80 },
  { label: '无咖啡因咖啡', mg: 5 },
]

const HALF_LIVES = [
  { value: '5', label: '5 小时（吸烟者 / 快代谢）' },
  { value: '5.7', label: '5.7 小时（常见平均值）' },
  { value: '7', label: '7 小时（慢代谢 / 孕期）' },
  { value: '9', label: '9 小时（口服避孕药等）' },
]

const HOURS = [0, 1, 2, 3, 4, 6, 8, 10, 12, 16, 20, 24]

export default function CaffeineCurveTool() {
  const [drink, setDrink] = useState('手冲咖啡 240ml')
  const [cups, setCups] = useState('2')
  const [time, setTime] = useState('14:00')
  const [halfLife, setHalfLife] = useState('5.7')
  const [bedtime, setBedtime] = useState('23:30')
  const [sensitive, setSensitive] = useState('50')

  const result = useMemo(() => {
    const chosen = DRINKS.find(item => item.label === drink) ?? DRINKS[1]
    const total = chosen.mg * Math.max(0, Number(cups) || 0)
    const hl = Math.max(2, Number(halfLife) || 5.7)
    const limit = Math.max(10, Number(sensitive) || 50)
    const [hour, minute] = time.split(':').map(Number)
    const [bedHour, bedMinute] = bedtime.split(':').map(Number)
    const intake = (Number.isFinite(hour) ? hour : 14) + (Number.isFinite(minute) ? minute : 0) / 60
    const bed = (Number.isFinite(bedHour) ? bedHour : 23) + (Number.isFinite(bedMinute) ? bedMinute : 30) / 60
    const beforeBed = (bed - intake + 24) % 24
    const remaining = total * Math.pow(0.5, beforeBed / hl)
    const curve = HOURS.map(offset => ({
      offset,
      value: total * Math.pow(0.5, offset / hl),
    }))
    const safeGap = hl * Math.log2(total / limit)
    const lastCup = ((bed - safeGap) % 24 + 24) % 24
    const format = (value: number) => {
      const wrapped = ((value % 24) + 24) % 24
      const h = Math.floor(wrapped)
      const m = Math.round((wrapped - h) * 60)
      return `${String(h).padStart(2, '0')}:${(m === 60 ? 0 : m).toString().padStart(2, '0')}`
    }
    return { total, hl, limit, beforeBed, remaining, curve, safeGap, lastCup: format(lastCup), intake: format(intake) }
  }, [drink, cups, time, halfLife, bedtime, sensitive])

  const verdict =
    result.remaining > result.limit
      ? `睡前预计残留 ${result.remaining.toFixed(0)} mg，高于你的耐受阈值 ${result.limit} mg，可能影响入睡`
      : `睡前预计残留 ${result.remaining.toFixed(0)} mg，低于耐受阈值 ${result.limit} mg，影响较小`

  return (
    <ToolLayout title="咖啡因代谢曲线" description="咖啡因半衰期约 5–7 小时，按摄入量与半衰期推算体内残留，判断这一杯会不会影响今晚睡眠。">
      <Panel title="摄入">
        <div className="grid2">
          <Field label="饮品">
            <Select value={drink} onChange={setDrink} options={DRINKS.map(item => ({ value: item.label, label: `${item.label}（${item.mg} mg）` }))} />
          </Field>
          <Field label="杯数">
            <Input value={cups} onChange={setCups} type="number" min={0} max={10} step={1} />
          </Field>
          <Field label="饮用时间">
            <Input value={time} onChange={setTime} type="time" ariaLabel="饮用时间" />
          </Field>
          <Field label="计划入睡时间">
            <Input value={bedtime} onChange={setBedtime} type="time" ariaLabel="入睡时间" />
          </Field>
          <Field label="半衰期">
            <Select value={halfLife} onChange={setHalfLife} options={HALF_LIVES} />
          </Field>
          <Field label="影响睡眠的阈值 (mg)" hint="对咖啡因敏感的人可填 20–30">
            <Input value={sensitive} onChange={setSensitive} type="number" min={10} max={200} step={5} />
          </Field>
        </div>
      </Panel>

      <Panel title="结论">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
          <span className={result.remaining > result.limit ? 'chip' : 'chip chip-ok'}>{verdict}</span>
        </div>
        <table className="data-table" style={{ marginTop: 12 }}>
          <tbody>
            <tr>
              <td>本次摄入总量</td>
              <td className="mono" style={{ textAlign: 'right' }}>{result.total.toFixed(0)} mg</td>
            </tr>
            <tr>
              <td>距入睡时间</td>
              <td className="mono" style={{ textAlign: 'right' }}>{result.beforeBed.toFixed(1)} 小时</td>
            </tr>
            <tr>
              <td>睡前体内残留</td>
              <td className="mono" style={{ textAlign: 'right' }}>{result.remaining.toFixed(0)} mg</td>
            </tr>
            <tr>
              <td>按阈值反推的最后安全时间</td>
              <td className="mono" style={{ textAlign: 'right' }}>{result.lastCup}</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="残留曲线">
        <table className="data-table">
          <thead>
            <tr>
              <th>摄入后</th>
              {result.curve.map(point => (
                <th key={point.offset} className="mono">{point.offset}h</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>体内残留 (mg)</td>
              {result.curve.map(point => (
                <td key={point.offset} className="mono">{point.value.toFixed(0)}</td>
              ))}
            </tr>
          </tbody>
        </table>
        <div className="faint" style={{ marginTop: 8 }}>
          按半衰期 {result.hl} 小时指数衰减：残留 = 摄入量 × 0.5^(t / 半衰期)。
        </div>
      </Panel>

      <Panel title="常见参考">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>健康成年人每天咖啡因摄入建议不超过 400 mg，单次不超过 200 mg。</li>
          <li>孕期建议控制在 200 mg 以内；青少年按体重换算通常更低。</li>
          <li>咖啡因还会推迟褪黑素分泌，即使残留量不高，睡前 6 小时内饮用也可能缩短深睡。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
