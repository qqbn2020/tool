import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Shape = 'plate' | 'round' | 'tube' | 'hex' | 'square'

const shapes = [
  { value: 'plate', label: '钢板 / 板材' },
  { value: 'round', label: '圆棒' },
  { value: 'tube', label: '圆管' },
  { value: 'hex', label: '六角棒' },
  { value: 'square', label: '方钢' },
]

const densities = [
  { value: '7.85', label: '碳钢 7.85' },
  { value: '7.93', label: '不锈钢 304 7.93' },
  { value: '8.0', label: '不锈钢 316 8.0' },
  { value: '2.70', label: '铝 2.70' },
  { value: '8.96', label: '紫铜 8.96' },
  { value: '8.5', label: '黄铜 8.5' },
  { value: '4.51', label: '钛 4.51' },
  { value: '1.19', label: 'PVC 1.19' },
]

export default function MaterialWeightTool() {
  const [shape, setShape] = useState<Shape>('plate')
  const [a, setA] = useState('1000')
  const [b, setB] = useState('1000')
  const [c, setC] = useState('5')
  const [inner, setInner] = useState('90')
  const [density, setDensity] = useState('7.85')
  const [qty, setQty] = useState('1')
  const toast = useToast()

  const result = useMemo(() => {
    const x = Number(a)
    const y = Number(b)
    const z = Number(c)
    const di = Number(inner)
    const rho = Number(density) / 1000 // g/cm³ → kg/cm³? 用 mm 计算时: 体积 mm³ * ρ(g/cm³)/1000 = g
    const n = Math.max(1, Number(qty) || 1)
    if (![x, y, z].every(v => Number.isFinite(v) && v > 0)) return { ok: false as const, error: '尺寸需为正数（单位 mm）' }
    let volume = 0
    let formula = ''
    if (shape === 'plate') {
      volume = x * y * z
      formula = `${x} × ${y} × ${z} mm`
    } else if (shape === 'round') {
      volume = Math.PI * (x / 2) ** 2 * y
      formula = `φ${x} × ${y} mm`
    } else if (shape === 'tube') {
      if (!Number.isFinite(di) || di <= 0 || di >= x) return { ok: false as const, error: '内径需为正且小于外径' }
      volume = Math.PI * ((x / 2) ** 2 - (di / 2) ** 2) * y
      formula = `φ${x}×${di} × ${y} mm`
    } else if (shape === 'hex') {
      volume = (Math.sqrt(3) / 2) * x * x * y
      formula = `对边 ${x} × ${y} mm`
    } else {
      volume = x * x * y
      formula = `${x} × ${y} mm`
    }
    const grams = volume * rho
    const kg = (grams / 1000) * n
    return { ok: true as const, volume, grams, kg, perPiece: grams / 1000, n, formula, rho }
  }, [shape, a, b, c, inner, density, qty])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`规格：${result.formula}，共 ${result.n} 件`)
    lines.push(`体积：${(result.volume / 1000).toFixed(2)} cm³（${result.volume.toFixed(0)} mm³）`)
    lines.push(`单件重量：${result.perPiece.toFixed(3)} kg`)
    lines.push(`总重量：${result.kg.toFixed(3)} kg = ${(result.kg * 2).toFixed(3)} 斤`)
    lines.push('')
    lines.push(`按 6 元/kg 估算材料费：${(result.kg * 6).toFixed(2)} 元`)
    lines.push(`按 8 元/kg 估算（不锈钢）：${(result.kg * 8).toFixed(2)} 元`)
    lines.push(`每米重量：${((result.kg / result.n) / (Number(b) / 1000)).toFixed(3)} kg/m`)
    return lines.join('\n')
  }, [result, b])

  return (
    <ToolLayout
      title="材料重量计算"
      description="按形状与尺寸算钢板、圆棒、管材、六角棒、方钢的体积与重量，支持多件与常用材质密度。"
    >
      <Panel title="形状与尺寸">
        <div className="grid2">
          <Field label="形状">
            <Select value={shape} onChange={v => setShape(v as Shape)} options={shapes} ariaLabel="形状" />
          </Field>
          <Field label="材质密度">
            <Select value={density} onChange={setDensity} options={densities} ariaLabel="密度" />
          </Field>
          <Field label={shape === 'plate' ? '长（mm）' : shape === 'tube' ? '外径（mm）' : '边长 / 直径（mm）'}>
            <Input value={a} onChange={setA} type="number" step={1} ariaLabel="尺寸一" />
          </Field>
          <Field label={shape === 'plate' ? '宽（mm）' : '长度（mm）'}>
            <Input value={b} onChange={setB} type="number" step={1} ariaLabel="尺寸二" />
          </Field>
          {shape === 'plate' && (
            <Field label="厚度（mm）">
              <Input value={c} onChange={setC} type="number" step={0.1} ariaLabel="厚度" />
            </Field>
          )}
          {shape === 'tube' && (
            <Field label="内径（mm）">
              <Input value={inner} onChange={setInner} type="number" step={0.1} ariaLabel="内径" />
            </Field>
          )}
          <Field label="数量（件）">
            <Input value={qty} onChange={setQty} type="number" min={1} step={1} ariaLabel="数量" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.kg.toFixed(3)} kg</span>
            <span className="chip mono">单件 {result.perPiece.toFixed(3)} kg</span>
            <span className="chip mono">{(result.volume / 1000).toFixed(1)} cm³</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>规格</td><td className="mono">{result.formula}</td></tr>
              <tr><td>体积</td><td className="mono">{(result.volume / 1000).toFixed(2)} cm³</td></tr>
              <tr><td>单件重量</td><td className="mono">{result.perPiece.toFixed(3)} kg</td></tr>
              <tr><td>{result.n} 件总重</td><td className="mono">{result.kg.toFixed(3)} kg</td></tr>
              <tr><td>折合市斤</td><td className="mono">{(result.kg * 2).toFixed(2)} 斤</td></tr>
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
        <ResultBox value={text} rows={9} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>重量 = 体积 × 密度，尺寸按 mm 输入，密度按 g/cm³，换算后得到 kg。</li>
          <li>六角棒按对边距计算截面积 √3/2·a²，方钢按边长平方。</li>
          <li>理论重量不含公差、镀层与加工余量，采购报价通常再加 3–5% 损耗。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
