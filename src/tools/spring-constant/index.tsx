import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const materials = [
  { value: '79.3', label: '弹簧钢（G=79.3 GPa）' },
  { value: '72', label: '不锈钢 304（G=72 GPa）' },
  { value: '40', label: '磷青铜（G=40 GPa）' },
  { value: '26', label: '黄铜（G=26 GPa）' },
  { value: '3.7', label: '橡胶（G=3.7 GPa）' },
]

export default function SpringConstantTool() {
  const [wire, setWire] = useState('1')
  const [mean, setMean] = useState('10')
  const [coils, setCoils] = useState('10')
  const [g, setG] = useState('79.3')
  const [load, setLoad] = useState('10')
  const toast = useToast()

  const result = useMemo(() => {
    const d = Number(wire)
    const D = Number(mean)
    const n = Number(coils)
    const shear = Number(g)
    const f = Number(load)
    if (![d, D, n, shear].every(v => Number.isFinite(v) && v > 0)) return { ok: false as const, error: '线径、中径、圈数与材料模量都需大于 0' }
    if (d >= D) return { ok: false as const, error: '线径必须小于弹簧中径' }
    const k = (shear * 1000 * d ** 4) / (8 * D ** 3 * n)
    const index = D / d
    const wahl = (4 * index - 1) / (4 * index - 4) + 0.615 / index
    const stress = Number.isFinite(f) ? (8 * wahl * f * D) / (Math.PI * d ** 3) : 0
    return { ok: true as const, k, index, wahl, stress, deflection: Number.isFinite(f) ? f / k : 0, f }
  }, [wire, mean, coils, g, load])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`刚度 k = ${result.k.toFixed(4)} N/mm（${(result.k * 1000).toFixed(2)} N/m）`)
    lines.push(`旋绕比 C = D/d = ${result.index.toFixed(2)}`)
    lines.push(`Wahl 修正系数 = ${result.wahl.toFixed(3)}`)
    lines.push(`每 1 N 变形：${(1 / result.k).toFixed(4)} mm`)
    if (result.f) {
      lines.push('')
      lines.push(`受 ${result.f} N 载荷时：`)
      lines.push(`  变形量 ${result.deflection.toFixed(3)} mm`)
      lines.push(`  最大切应力 ${result.stress.toFixed(1)} MPa`)
      lines.push(`  是否超过弹簧钢许用值（约 700 MPa）：${result.stress > 700 ? '是，需加大线径' : '否，可接受'}`)
    }
    lines.push('')
    lines.push('旋绕比建议 4–12，过小难卷制，过大易颤动。')
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="弹簧刚度计算"
      description="按线径、中径、有效圈数与材料切变模量算压缩弹簧刚度，并给出旋绕比、Wahl 修正与切应力。"
    >
      <Panel title="弹簧参数">
        <div className="grid2">
          <Field label="线径 d（mm）">
            <Input value={wire} onChange={setWire} type="number" step={0.05} ariaLabel="线径" />
          </Field>
          <Field label="中径 D（mm）" hint="外径 − 线径">
            <Input value={mean} onChange={setMean} type="number" step={0.1} ariaLabel="中径" />
          </Field>
          <Field label="有效圈数 n">
            <Input value={coils} onChange={setCoils} type="number" step={0.5} ariaLabel="有效圈数" />
          </Field>
          <Field label="材料切变模量">
            <Select value={g} onChange={setG} options={materials} ariaLabel="材料" />
          </Field>
          <Field label="工作载荷（N）" hint="留空则只算刚度">
            <Input value={load} onChange={setLoad} type="number" step={0.1} ariaLabel="工作载荷" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">k = {result.k.toFixed(3)} N/mm</span>
            <span className="chip mono">C = {result.index.toFixed(2)}</span>
            <span className="chip mono">{result.deflection.toFixed(2)} mm</span>
            <span className="chip mono">{result.stress.toFixed(0)} MPa</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>刚度</td><td className="mono">{result.k.toFixed(4)} N/mm</td></tr>
              <tr><td>旋绕比 C</td><td className="mono">{result.index.toFixed(2)}</td></tr>
              <tr><td>Wahl 系数</td><td className="mono">{result.wahl.toFixed(3)}</td></tr>
              <tr><td>变形量</td><td className="mono">{result.deflection.toFixed(3)} mm</td></tr>
              <tr><td>最大切应力</td><td className="mono">{result.stress.toFixed(1)} MPa</td></tr>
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
          <li>刚度公式：k = G·d⁴ / (8·D³·n)，G 取 GPa、尺寸取 mm 时结果为 N/mm。</li>
          <li>Wahl 修正系数用来补偿弹簧丝内侧的应力集中：K = (4C−1)/(4C−4) + 0.615/C。</li>
          <li>有效圈数不含两端并紧的支撑圈，实际总圈数 = 有效圈数 + 2（两端各 1 圈）。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
