import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const materials = [
  { value: '0.024', label: '聚氨酯发泡 0.024' },
  { value: '0.03', label: '岩棉 0.03' },
  { value: '0.04', label: '挤塑板 XPS 0.04' },
  { value: '0.045', label: '玻璃棉 0.045' },
  { value: '0.13', label: '红砖 0.13' },
  { value: '0.5', label: '松木 0.5' },
  { value: '1.4', label: '混凝土 1.4' },
  { value: '45', label: '不锈钢 45' },
  { value: '237', label: '铝 237' },
  { value: '401', label: '铜 401' },
]

export default function HeatConductionTool() {
  const [k, setK] = useState('0.04')
  const [thickness, setThickness] = useState('50')
  const [area, setArea] = useState('10')
  const [delta, setDelta] = useState('20')
  const [hours, setHours] = useState('24')
  const toast = useToast()

  const result = useMemo(() => {
    const lambda = Number(k)
    const d = Number(thickness) / 1000
    const a = Number(area)
    const dt = Number(delta)
    const h = Number(hours)
    if (!Number.isFinite(lambda) || lambda <= 0) return { ok: false as const, error: '导热系数需大于 0' }
    if (!Number.isFinite(d) || d <= 0) return { ok: false as const, error: '厚度需大于 0' }
    if (!Number.isFinite(a) || a <= 0) return { ok: false as const, error: '面积需大于 0' }
    if (!Number.isFinite(h) || h <= 0) return { ok: false as const, error: '时长需大于 0' }
    const resistance = d / lambda
    const u = 1 / resistance
    const flux = (lambda / d) * dt
    const power = flux * a
    const energy = (power * h) / 1000
    return { ok: true as const, resistance, u, flux, power, energy, h }
  }, [k, thickness, area, delta, hours])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`导热系数 λ = ${k} W/(m·K)，厚度 ${thickness} mm，面积 ${area} m²，温差 ${delta} K`)
    lines.push(`热阻 R = ${result.resistance.toFixed(4)} m²·K/W`)
    lines.push(`传热系数 U = ${result.u.toFixed(3)} W/(m²·K)`)
    lines.push(`热流密度 q = ${result.flux.toFixed(2)} W/m²`)
    lines.push(`总热流 Q = ${result.power.toFixed(1)} W`)
    lines.push('')
    lines.push(`${hours} 小时散热量：${result.energy.toFixed(2)} kWh`)
    lines.push(`折合热量：${(result.energy * 3.6).toFixed(1)} MJ`)
    lines.push(`按电价 0.6 元/度折算能耗成本：${(result.energy * 0.6).toFixed(2)} 元`)
    return lines.join('\n')
  }, [result, k, thickness, area, delta, hours])

  return (
    <ToolLayout
      title="热传导计算"
      description="按傅里叶定律 Q = λ·A·ΔT/d 算平板热流、热阻与传热系数，可估算保温层能耗。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="材料">
            <Select value={k} onChange={setK} options={materials} ariaLabel="材料" />
          </Field>
          <Field label="导热系数 λ（W/(m·K)）">
            <Input value={k} onChange={setK} type="number" step={0.001} ariaLabel="导热系数" />
          </Field>
          <Field label="厚度（mm）">
            <Input value={thickness} onChange={setThickness} type="number" step={1} ariaLabel="厚度" />
          </Field>
          <Field label="面积（m²）">
            <Input value={area} onChange={setArea} type="number" step={0.1} ariaLabel="面积" />
          </Field>
          <Field label="温差（K 或 °C）">
            <Input value={delta} onChange={setDelta} type="number" step={0.1} ariaLabel="温差" />
          </Field>
          <Field label="持续时长（小时）">
            <Input value={hours} onChange={setHours} type="number" step={1} ariaLabel="时长" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.power.toFixed(1)} W</span>
            <span className="chip mono">R {result.resistance.toFixed(3)}</span>
            <span className="chip mono">U {result.u.toFixed(3)}</span>
            <span className="chip mono">{result.energy.toFixed(2)} kWh</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>热阻 R = d/λ</td><td className="mono">{result.resistance.toFixed(4)} m²·K/W</td></tr>
              <tr><td>传热系数 U = 1/R</td><td className="mono">{result.u.toFixed(3)} W/(m²·K)</td></tr>
              <tr><td>热流密度 q</td><td className="mono">{result.flux.toFixed(2)} W/m²</td></tr>
              <tr><td>总热流 Q</td><td className="mono">{result.power.toFixed(1)} W</td></tr>
              <tr><td>{hours} 小时能量</td><td className="mono">{result.energy.toFixed(2)} kWh</td></tr>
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
          <li>傅里叶定律：Q = λ·A·ΔT/d，仅适用于单层平板稳态导热，不考虑对流与辐射。</li>
          <li>多层墙体把热阻串联相加（R总 = Σd/λ），空气层与表面换热系数也需计入。</li>
          <li>保温层厚度翻倍热流约减半，但边际收益递减，工程上常按经济厚度（5–10 年回收期）取值。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
