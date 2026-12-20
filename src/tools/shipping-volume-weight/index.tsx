import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const divisors: Array<{ key: string; label: string; value: number }> = [
  { key: '6000', label: '6000（国内快递常用）', value: 6000 },
  { key: '8000', label: '8000（专线 / 航空）', value: 8000 },
  { key: '5000', label: '5000（部分国际）', value: 5000 },
  { key: '4800', label: '4800（海运）', value: 4800 },
]

export default function ShippingVolumeWeightTool() {
  const [l, setL] = useState('40')
  const [w, setW] = useState('30')
  const [h, setH] = useState('20')
  const [kg, setKg] = useState('3')
  const [divisor, setDivisor] = useState('6000')
  const toast = useToast()

  const result = useMemo(() => {
    const L = Number(l)
    const W = Number(w)
    const H = Number(h)
    const real = Number(kg)
    const d = Number(divisor)
    if (![L, W, H, real, d].every(Number.isFinite)) return { ok: false as const, error: '请输入有效数值' }
    if (L <= 0 || W <= 0 || H <= 0) return { ok: false as const, error: '尺寸需大于 0' }
    if (real <= 0) return { ok: false as const, error: '实重需大于 0' }
    const volume = (L * W * H) / 1000000
    const volumetric = (L * W * H) / d
    const chargeable = Math.max(real, volumetric)
    const rounded = Math.ceil(chargeable * 2) / 2
    const ratio = volumetric / real
    const rows = divisors.map(x => ({
      label: x.label,
      volumetric: (L * W * H) / x.value,
      chargeable: Math.max(real, (L * W * H) / x.value),
    }))
    return { ok: true as const, volume, volumetric, chargeable, rounded, ratio, rows, lighter: volumetric > real }
  }, [l, w, h, kg, divisor])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`尺寸 ${l}×${w}×${h} cm，实重 ${kg} kg`)
    lines.push(`体积 ${result.volume.toFixed(4)} m³`)
    lines.push(`体积重 ${result.volumetric.toFixed(3)} kg（除数 ${divisor}）`)
    lines.push(`计费重量 ${result.chargeable.toFixed(3)} kg，进位后 ${result.rounded} kg`)
    lines.push(`抛重比 ${result.ratio.toFixed(2)}（${result.lighter ? '抛货，按体积重计费' : '重货，按实重计费'}）`)
    lines.push('')
    lines.push('不同除数下的体积重与计费重：')
    for (const r of result.rows) lines.push(`  ${r.label}\t体积重 ${r.volumetric.toFixed(2)} kg\t计费 ${r.chargeable.toFixed(2)} kg`)
    return lines.join('\n')
  }, [result, l, w, h, kg, divisor])

  return (
    <ToolLayout
      title="物流体积重计算"
      description="按长宽高算体积重，比较实重取大者为计费重量，并给出抛重比与不同除数的对比。"
    >
      <Panel title="尺寸与重量">
        <div className="grid2">
          <Field label="长（cm）">
            <Input value={l} onChange={setL} type="number" step={0.1} ariaLabel="长" />
          </Field>
          <Field label="宽（cm）">
            <Input value={w} onChange={setW} type="number" step={0.1} ariaLabel="宽" />
          </Field>
          <Field label="高（cm）">
            <Input value={h} onChange={setH} type="number" step={0.1} ariaLabel="高" />
          </Field>
          <Field label="实际重量（kg）">
            <Input value={kg} onChange={setKg} type="number" step={0.1} ariaLabel="实重" />
          </Field>
          <Field label="体积重除数">
            <Select value={divisor} onChange={setDivisor} options={divisors.map(d => ({ value: d.key, label: d.label }))} ariaLabel="除数" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="计费结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="chip chip-ok mono">计费 {result.rounded} kg</span>
            <span className="chip mono">体积重 {result.volumetric.toFixed(2)} kg</span>
            <span className="chip mono">抛重比 {result.ratio.toFixed(2)}</span>
            <span className="chip mono">{result.lighter ? '抛货' : '重货'}</span>
          </div>
          <table className="data-table">
            <thead><tr><th>除数</th><th>体积重（kg）</th><th>计费重量（kg）</th></tr></thead>
            <tbody>
              {result.rows.map(r => (
                <tr key={r.label}>
                  <td>{r.label}</td>
                  <td className="mono">{r.volumetric.toFixed(2)}</td>
                  <td className="mono">{r.chargeable.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="文本结果"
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

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>体积重 = 长 × 宽 × 高 (cm) ÷ 除数，国内快递常用 6000，即 6000 cm³ 折 1 kg。</li>
          <li>快递计费重量取「实重」与「体积重」较大者，并按 0.5 kg 或 1 kg 向上进位（本工具按 0.5 kg 进位）。</li>
          <li>抛重比大于 1 说明是抛货，压缩包装、拆分包裹通常比直接付体积重更省钱。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
