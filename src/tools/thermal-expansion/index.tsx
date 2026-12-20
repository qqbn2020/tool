import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const materials = [
  { value: '0.000023', label: '铝 23×10⁻⁶' },
  { value: '0.000017', label: '铜 17×10⁻⁶' },
  { value: '0.000012', label: '钢/铁 12×10⁻⁶' },
  { value: '0.000010', label: '混凝土 10×10⁻⁶' },
  { value: '0.0000086', label: '玻璃 8.6×10⁻⁶' },
  { value: '0.0000024', label: '石英玻璃 2.4×10⁻⁶' },
  { value: '0.00007', label: 'PVC 70×10⁻⁶' },
  { value: '0.00012', label: '聚丙烯 PP 120×10⁻⁶' },
]

export default function ThermalExpansionTool() {
  const [alpha, setAlpha] = useState('0.000012')
  const [length, setLength] = useState('10')
  const [unit, setUnit] = useState<'m' | 'mm'>('m')
  const [dT, setDT] = useState('40')
  const toast = useToast()

  const result = useMemo(() => {
    const a = Number(alpha)
    const l = Number(length)
    const t = Number(dT)
    if (!Number.isFinite(a) || a < 0) return { ok: false as const, error: '线膨胀系数需为非负数' }
    if (!Number.isFinite(l) || l <= 0) return { ok: false as const, error: '长度需大于 0' }
    if (!Number.isFinite(t)) return { ok: false as const, error: '温差需为数字' }
    const meters = unit === 'm' ? l : l / 1000
    const deltaL = a * meters * t
    return { ok: true as const, deltaL, total: meters + deltaL, meters, a, t }
  }, [alpha, length, unit, dT])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`线膨胀系数 α = ${(result.a * 1e6).toFixed(2)} ×10⁻⁶ /K`)
    lines.push(`原始长度 L₀ = ${result.meters.toFixed(4)} m，温差 ΔT = ${result.t} K`)
    lines.push(`伸长量 ΔL = ${(result.deltaL * 1000).toFixed(3)} mm`)
    lines.push(`膨胀后长度 = ${result.total.toFixed(6)} m`)
    lines.push(`相对伸长率 = ${(result.deltaL / result.meters * 100).toFixed(4)}%`)
    lines.push('')
    lines.push(`不同温差下的伸长量：`)
    for (const dt of [10, 20, 50, 100]) {
      lines.push(`  ΔT = ${dt} K → ${(result.a * result.meters * dt * 1000).toFixed(3)} mm`)
    }
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="热膨胀计算"
      description="按线膨胀系数、长度与温差算伸长量（ΔL = α·L·ΔT），支持铝、钢、玻璃等常用材料。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="材料">
            <Select value={alpha} onChange={setAlpha} options={materials} ariaLabel="材料" />
          </Field>
          <Field label="线膨胀系数 α（/K）">
            <Input value={alpha} onChange={setAlpha} type="number" step={0.000001} ariaLabel="线膨胀系数" />
          </Field>
          <Field label="原始长度">
            <Input value={length} onChange={setLength} type="number" step={0.1} ariaLabel="长度" />
          </Field>
          <Field label="长度单位">
            <Select
              value={unit}
              onChange={value => setUnit(value as 'm' | 'mm')}
              options={[
                { value: 'm', label: '米 m' },
                { value: 'mm', label: '毫米 mm' },
              ]}
              ariaLabel="长度单位"
            />
          </Field>
          <Field label="温差 ΔT（K 或 °C）" hint="升温为正，降温为负">
            <Input value={dT} onChange={setDT} type="number" step={1} ariaLabel="温差" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">ΔL {(result.deltaL * 1000).toFixed(3)} mm</span>
            <span className="chip mono">L {(result.total).toFixed(4)} m</span>
            <span className="chip mono">{(result.deltaL / result.meters * 100).toFixed(3)}%</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>伸长量</td><td className="mono">{(result.deltaL * 1000).toFixed(3)} mm</td></tr>
              <tr><td>膨胀后长度</td><td className="mono">{result.total.toFixed(6)} m</td></tr>
              <tr><td>相对伸长率</td><td className="mono">{(result.deltaL / result.meters * 100).toFixed(4)}%</td></tr>
              <tr><td>每米伸长</td><td className="mono">{(result.a * result.t * 1000).toFixed(3)} mm/m</td></tr>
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
          <li>线性膨胀：ΔL = α·L₀·ΔT，α 单位 1/K，钢材约 12×10⁻⁶/K，即每米每 100 K 伸长约 1.2 mm。</li>
          <li>长轨道、桥梁需设伸缩缝；管道热应力按 E·α·ΔT 估算，钢约 2.4 MPa/K。</li>
          <li>双金属片正是利用两种材料 α 差异产生弯曲，用于温控开关。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
