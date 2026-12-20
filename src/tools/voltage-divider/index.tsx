import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'divider' | 'splitter'

interface Result {
  ok: boolean
  error: string
  isDivider: boolean
  out: number
  i: number
  p1: number
  p2: number
  total: number
  rp: number
  v: number
  i1: number
  i2: number
}

const empty: Result = {
  ok: false,
  error: '',
  isDivider: true,
  out: 0,
  i: 0,
  p1: 0,
  p2: 0,
  total: 0,
  rp: 0,
  v: 0,
  i1: 0,
  i2: 0,
}

export default function VoltageDividerTool() {
  const [mode, setMode] = useState<Mode>('divider')
  const [vin, setVin] = useState('12')
  const [r1, setR1] = useState('10')
  const [r2, setR2] = useState('4.7')
  const [current, setCurrent] = useState('5')
  const [r3, setR3] = useState('10')
  const toast = useToast()

  const result = useMemo<Result>(() => {
    if (mode === 'divider') {
      const v = Number(vin)
      const a = Number(r1)
      const b = Number(r2)
      if (![v, a, b].every(x => Number.isFinite(x))) return { ...empty, error: '请输入有效数值' }
      if (a + b === 0) return { ...empty, error: '电阻和不能为 0' }
      const out = (v * b) / (a + b)
      const i = v / (a + b)
      return { ...empty, ok: true, isDivider: true, out, i, p1: i * i * a, p2: i * i * b, total: v * i }
    }
    const it = Number(current)
    const a = Number(r1)
    const b = Number(r3)
    if (![it, a, b].every(x => Number.isFinite(x))) return { ...empty, isDivider: false, error: '请输入有效数值' }
    if (a <= 0 || b <= 0) return { ...empty, isDivider: false, error: '电阻需大于 0' }
    const rp = (a * b) / (a + b)
    const v = it * rp
    return { ...empty, ok: true, isDivider: false, rp, v, i1: v / a, i2: v / b, total: it }
  }, [mode, vin, r1, r2, current, r3])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    if (result.isDivider) {
      lines.push(`输入 ${vin} V，R1 = ${r1} kΩ，R2 = ${r2} kΩ`)
      lines.push(`输出电压 Vout = ${result.out.toFixed(4)} V`)
      lines.push(`分压比 = ${(result.out / Number(vin)).toFixed(4)}`)
      lines.push(`回路电流 = ${result.i.toFixed(3)} mA`)
      lines.push(`R1 功耗 ${result.p1.toFixed(2)} mW，R2 功耗 ${result.p2.toFixed(2)} mW`)
      lines.push(`总功耗 ${result.total.toFixed(2)} mW`)
    } else {
      lines.push(`总电流 ${current} mA，并联 R1 = ${r1} kΩ，R2 = ${r3} kΩ`)
      lines.push(`等效电阻 = ${result.rp.toFixed(4)} kΩ`)
      lines.push(`端电压 = ${result.v.toFixed(4)} V`)
      lines.push(`R1 支路 ${result.i1.toFixed(3)} mA`)
      lines.push(`R2 支路 ${result.i2.toFixed(3)} mA`)
    }
    return lines.join('\n')
  }, [result, vin, r1, r2, current, r3])

  return (
    <ToolLayout
      title="分压与分流计算"
      description="电阻分压算输出电压与功耗，或并联分流算支路电流，输入单位统一为 kΩ 与 mA。"
    >
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as Mode)}
          options={[
            { value: 'divider', label: '电阻分压' },
            { value: 'splitter', label: '并联分流' },
          ]}
        />
      </Panel>

      {mode === 'divider' ? (
        <Panel title="分压参数">
          <div className="grid2">
            <Field label="输入电压（V）">
              <Input value={vin} onChange={setVin} type="number" step={0.1} ariaLabel="输入电压" />
            </Field>
            <Field label="R1（kΩ）" hint="上臂电阻">
              <Input value={r1} onChange={setR1} type="number" step={0.1} ariaLabel="R1" />
            </Field>
            <Field label="R2（kΩ）" hint="下臂电阻，输出取自 R2 两端">
              <Input value={r2} onChange={setR2} type="number" step={0.1} ariaLabel="R2" />
            </Field>
          </div>
        </Panel>
      ) : (
        <Panel title="分流参数">
          <div className="grid2">
            <Field label="总电流（mA）">
              <Input value={current} onChange={setCurrent} type="number" step={0.1} ariaLabel="总电流" />
            </Field>
            <Field label="R1（kΩ）">
              <Input value={r1} onChange={setR1} type="number" step={0.1} ariaLabel="分流R1" />
            </Field>
            <Field label="R2（kΩ）">
              <Input value={r3} onChange={setR3} type="number" step={0.1} ariaLabel="分流R2" />
            </Field>
          </div>
        </Panel>
      )}

      {!result.ok && <div style={{ color: 'var(--danger)' }}>{result.error}</div>}

      {result.ok && (
        <Panel title="结果">
          {result.isDivider ? (
            <table className="data-table">
              <tbody>
                <tr><td>输出电压</td><td className="mono">{result.out.toFixed(4)} V</td></tr>
                <tr><td>回路电流</td><td className="mono">{result.i.toFixed(3)} mA</td></tr>
                <tr><td>R1 功耗</td><td className="mono">{result.p1.toFixed(2)} mW</td></tr>
                <tr><td>R2 功耗</td><td className="mono">{result.p2.toFixed(2)} mW</td></tr>
                <tr><td>总功耗</td><td className="mono">{result.total.toFixed(2)} mW</td></tr>
              </tbody>
            </table>
          ) : (
            <table className="data-table">
              <tbody>
                <tr><td>等效电阻</td><td className="mono">{result.rp.toFixed(4)} kΩ</td></tr>
                <tr><td>端电压</td><td className="mono">{result.v.toFixed(4)} V</td></tr>
                <tr><td>R1 支路</td><td className="mono">{result.i1.toFixed(3)} mA</td></tr>
                <tr><td>R2 支路</td><td className="mono">{result.i2.toFixed(3)} mA</td></tr>
                <tr><td>两支路之和</td><td className="mono">{(result.i1 + result.i2).toFixed(3)} mA</td></tr>
              </tbody>
            </table>
          )}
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
        <ResultBox value={text} rows={8} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>分压：Vout = Vin × R2/(R1+R2)，输出电流越小越接近理想值，带载时需按戴维南等效重新算。</li>
          <li>分流：并联电压相同，支路电流与电阻成反比，I₁ = I × R₂/(R₁+R₂)。</li>
          <li>分压电阻过大易受噪声与负载影响，一般取回路电流为负载电流的 10 倍以上。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
