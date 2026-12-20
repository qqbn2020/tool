import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const media = [
  { value: '343', label: '空气 20 °C（343 m/s）' },
  { value: '1481', label: '水 20 °C（1481 m/s）' },
  { value: '5100', label: '钢（5100 m/s）' },
  { value: '3430', label: '混凝土（3430 m/s）' },
  { value: '3230', label: '松木（3230 m/s）' },
]

export default function SoundEchoTool() {
  const [temp, setTemp] = useState('20')
  const [time, setTime] = useState('1.2')
  const [speed, setSpeed] = useState('343')
  const [mode, setMode] = useState<'air' | 'custom'>('air')
  const toast = useToast()

  const result = useMemo(() => {
    const t = Number(time)
    const custom = Number(speed)
    const celsius = Number(temp)
    if (!Number.isFinite(t) || t < 0) return { ok: false as const, error: '时间需为非负数' }
    const v = mode === 'air'
      ? (Number.isFinite(celsius) ? 331.3 + 0.606 * celsius : 343)
      : custom
    if (!Number.isFinite(v) || v <= 0) return { ok: false as const, error: '声速需大于 0' }
    const roundTrip = v * t
    const oneWay = roundTrip / 2
    return { ok: true as const, v, t, roundTrip, oneWay, celsius }
  }, [temp, time, speed, mode])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`声速：${result.v.toFixed(1)} m/s（${(result.v * 3.6).toFixed(1)} km/h）`)
    if (mode === 'air') lines.push(`按气温 ${result.celsius} °C 估算（331.3 + 0.606·t）`)
    lines.push(`回声往返时间：${result.t} s`)
    lines.push(`往返距离：${result.roundTrip.toFixed(2)} m`)
    lines.push(`单程距离（声源到反射面）：${result.oneWay.toFixed(2)} m`)
    lines.push('')
    lines.push('参考：')
    lines.push('  雷声 3 秒 ≈ 1 km（光速可忽略）')
    lines.push(`  本次延迟若为 1 s，距离约 ${(result.v / 2).toFixed(0)} m`)
    lines.push(`  声速温度系数 0.606 m/s 每 °C，0 °C 时约 331 m/s`)
    return lines.join('\n')
  }, [result, mode])

  return (
    <ToolLayout
      title="声速与回声测距"
      description="按气温算空气声速，再由回声往返时间折算距离；也可指定介质声速用于水声、超声测厚。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="介质声速">
            <Select
              value={mode === 'air' ? '343' : speed}
              onChange={value => {
                if (value === '343') {
                  setMode('air')
                } else {
                  setMode('custom')
                  setSpeed(value)
                }
              }}
              options={media}
              ariaLabel="介质"
            />
          </Field>
          {mode === 'air' ? (
            <Field label="气温（°C）">
              <Input value={temp} onChange={setTemp} type="number" step={1} ariaLabel="气温" />
            </Field>
          ) : (
            <Field label="自定义声速（m/s）">
              <Input value={speed} onChange={setSpeed} type="number" step={1} ariaLabel="声速" />
            </Field>
          )}
          <Field label="回声往返时间（s）">
            <Input value={time} onChange={setTime} type="number" step={0.01} ariaLabel="回声时间" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.oneWay.toFixed(2)} m</span>
            <span className="chip mono">{result.v.toFixed(0)} m/s</span>
            <span className="chip mono">往返 {result.roundTrip.toFixed(1)} m</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>声速</td><td className="mono">{result.v.toFixed(1)} m/s</td></tr>
              <tr><td>往返距离</td><td className="mono">{result.roundTrip.toFixed(2)} m</td></tr>
              <tr><td>单程距离</td><td className="mono">{result.oneWay.toFixed(2)} m</td></tr>
              <tr><td>每米所需时间</td><td className="mono">{((2 / result.v) * 1000).toFixed(3)} ms</td></tr>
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
          <li>空气中声速近似 v ≈ 331.3 + 0.606·t（°C），温度越高声速越快，与气压几乎无关。</li>
          <li>回声测距：距离 = 声速 × 往返时间 ÷ 2；超声波测距仪正是用这一原理。</li>
          <li>水中声速约 1480 m/s，是空气的 4.3 倍，因此声呐测距的盲区与精度要求不同。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
