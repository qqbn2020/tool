import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'diameter' | 'velocity'

export default function FlowPipeTool() {
  const [mode, setMode] = useState<Mode>('diameter')
  const [flow, setFlow] = useState('10')
  const [velocity, setVelocity] = useState('1.5')
  const [diameter, setDiameter] = useState('50')
  const toast = useToast()

  const result = useMemo(() => {
    const q = Number(flow)
    const v = Number(velocity)
    const d = Number(diameter)
    if (!Number.isFinite(q) || q <= 0) return { ok: false as const, error: '流量需大于 0' }
    const qm3s = q / 3600
    if (mode === 'diameter') {
      if (!Number.isFinite(v) || v <= 0) return { ok: false as const, error: '流速需大于 0' }
      const area = qm3s / v
      const dia = Math.sqrt((4 * area) / Math.PI) * 1000
      const reynolds = (v * (dia / 1000)) / 1.004e-6
      return { ok: true as const, dia, area, velocity: v, flow: q, reynolds }
    }
    if (!Number.isFinite(d) || d <= 0) return { ok: false as const, error: '管径需大于 0' }
    const area = (Math.PI * (d / 1000) ** 2) / 4
    const actual = qm3s / area
    const reynolds = (actual * (d / 1000)) / 1.004e-6
    return { ok: true as const, dia: d, area, velocity: actual, flow: q, reynolds }
  }, [mode, flow, velocity, diameter])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`流量 Q = ${result.flow} m³/h（${(result.flow / 3.6).toFixed(3)} L/s）`)
    lines.push(`流速 v = ${result.velocity.toFixed(3)} m/s`)
    lines.push(`管径 D = ${result.dia.toFixed(2)} mm（${(result.dia / 25.4).toFixed(2)} 英寸）`)
    lines.push(`过流面积 = ${(result.area * 1e6).toFixed(1)} mm²`)
    lines.push(`雷诺数 Re = ${result.reynolds.toExponential(3)}（${result.reynolds > 4000 ? '湍流' : result.reynolds < 2320 ? '层流' : '过渡区'}）`)
    lines.push('')
    lines.push('选管建议：')
    lines.push(`  DN 系列最接近：DN${[15, 20, 25, 32, 40, 50, 65, 80, 100, 125, 150, 200, 250, 300].reduce((best, cur) => Math.abs(cur - result.dia) < Math.abs(best - result.dia) ? cur : best, 15)}`)
    lines.push(`  按 1.0 m/s 经济流速复核，需管径 ${(Math.sqrt((4 * (result.flow / 3600)) / (Math.PI * 1.0)) * 1000).toFixed(1)} mm`)
    lines.push(`  按 2.5 m/s 复核：${(Math.sqrt((4 * (result.flow / 3600)) / (Math.PI * 2.5)) * 1000).toFixed(1)} mm`)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="流量与管径计算"
      description="按体积流量与流速推算所需管径，或按已知管径算实际流速与雷诺数，附 DN 选管建议。"
    >
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as Mode)}
          options={[
            { value: 'diameter', label: '算管径' },
            { value: 'velocity', label: '算流速' },
          ]}
        />
      </Panel>

      <Panel title="参数">
        <div className="grid2">
          <Field label="流量 Q（m³/h）">
            <Input value={flow} onChange={setFlow} type="number" step={0.1} ariaLabel="流量" />
          </Field>
          {mode === 'diameter' ? (
            <Field label="目标流速（m/s）" hint="给水常用 1.0–2.0">
              <Input value={velocity} onChange={setVelocity} type="number" step={0.1} ariaLabel="流速" />
            </Field>
          ) : (
            <Field label="管内径（mm）">
              <Input value={diameter} onChange={setDiameter} type="number" step={1} ariaLabel="管内径" />
            </Field>
          )}
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">D = {result.dia.toFixed(1)} mm</span>
            <span className="chip mono">v = {result.velocity.toFixed(2)} m/s</span>
            <span className="chip mono">Re = {result.reynolds.toExponential(2)}</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>流量（L/s）</td><td className="mono">{(result.flow / 3.6).toFixed(3)}</td></tr>
              <tr><td>过流面积</td><td className="mono">{(result.area * 1e6).toFixed(1)} mm²</td></tr>
              <tr><td>管径（英寸）</td><td className="mono">{(result.dia / 25.4).toFixed(2)}</td></tr>
              <tr><td>流态</td><td className="mono">{result.reynolds > 4000 ? '湍流' : result.reynolds < 2320 ? '层流' : '过渡区'}</td></tr>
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
        <ResultBox value={text} rows={11} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>连续性方程：Q = A·v，A = πD²/4；本工具内部统一换算成 m³/s 后计算。</li>
          <li>雷诺数 Re = v·D/ν，20 °C 水的运动黏度约 1.004×10⁻⁶ m²/s；Re&lt;2320 层流、&gt;4000 湍流。</li>
          <li>工程选管按经济流速控制：给水 1.0–2.0 m/s，消防 2.5–3.0 m/s，回水 0.8–1.2 m/s。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
