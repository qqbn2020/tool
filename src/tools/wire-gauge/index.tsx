import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Wire { awg: number; mm2: number; dia: number; amp: number }

const wires: Wire[] = [
  { awg: 22, mm2: 0.326, dia: 0.644, amp: 0.92 },
  { awg: 20, mm2: 0.518, dia: 0.812, amp: 1.5 },
  { awg: 18, mm2: 0.823, dia: 1.024, amp: 2.3 },
  { awg: 16, mm2: 1.31, dia: 1.29, amp: 3.7 },
  { awg: 14, mm2: 2.08, dia: 1.63, amp: 5.9 },
  { awg: 12, mm2: 3.31, dia: 2.05, amp: 9.3 },
  { awg: 10, mm2: 5.26, dia: 2.59, amp: 15 },
  { awg: 8, mm2: 8.37, dia: 3.26, amp: 24 },
  { awg: 6, mm2: 13.3, dia: 4.11, amp: 37 },
  { awg: 4, mm2: 21.2, dia: 5.19, amp: 60 },
  { awg: 2, mm2: 33.6, dia: 6.54, amp: 95 },
  { awg: 0, mm2: 53.5, dia: 8.25, amp: 150 },
]

type Mode = 'byAwg' | 'byAmp'

export default function WireGaugeTool() {
  const [mode, setMode] = useState<Mode>('byAwg')
  const [awg, setAwg] = useState('12')
  const [amp, setAmp] = useState('10')
  const [len, setLen] = useState('5')
  const [volt, setVolt] = useState('12')
  const toast = useToast()

  const result = useMemo(() => {
    const l = Number(len)
    const v = Number(volt)
    if (!Number.isFinite(l) || l <= 0) return { ok: false as const, error: '线路长度需大于 0' }
    let selected: Wire
    if (mode === 'byAwg') {
      const target = Number(awg)
      const found = wires.find(w => w.awg === target)
      if (!found) return { ok: false as const, error: '请选择表中的 AWG 规格' }
      selected = found
    } else {
      const target = Number(amp)
      if (!Number.isFinite(target) || target <= 0) return { ok: false as const, error: '电流需大于 0' }
      const bigger = wires.filter(w => w.amp >= target)
      if (bigger.length === 0) return { ok: false as const, error: '超出表内最大载流量（150 A），需并联多根或选更大截面' }
      selected = bigger[0]
    }
    const resistance = (0.0175 * l) / selected.mm2
    const drop = Number.isFinite(v) ? resistance * selected.amp : 0
    return { ok: true as const, selected, resistance, drop, dropPct: Number.isFinite(v) && v > 0 ? (drop / v) * 100 : 0, l, v }
  }, [mode, awg, amp, len, volt])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const w = result.selected
    const lines: string[] = []
    lines.push(`推荐线规：AWG ${w.awg}（${w.mm2} mm²，线径 ${w.dia} mm）`)
    lines.push(`载流量：${w.amp} A`)
    lines.push(`线路长度 ${result.l} m（单程）`)
    lines.push(`回路电阻 ≈ ${result.resistance.toFixed(4)} Ω`)
    lines.push(`满载压降 ≈ ${result.drop.toFixed(3)} V（${result.dropPct.toFixed(2)}%）`)
    lines.push(`末端电压 ≈ ${(result.v - result.drop).toFixed(3)} V`)
    lines.push('')
    lines.push('降一档更粗的规格：' + (wires.find(x => x.awg < w.awg) ? `AWG ${wires.filter(x => x.awg < w.awg).slice(-1)[0].awg}` : '已是最粗'))
    lines.push('压降超过 5% 时应升一级线径或缩短线路。')
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="线径与载流量对照"
      description="按 AWG 查截面与载流量，或按电流反查所需线规，并估算线路压降。"
    >
      <Panel title="查询方式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as Mode)}
          options={[
            { value: 'byAwg', label: '按 AWG 查' },
            { value: 'byAmp', label: '按电流选' },
          ]}
        />
        <div className="grid2" style={{ marginTop: 12 }}>
          {mode === 'byAwg' ? (
            <Field label="AWG 规格">
              <Input value={awg} onChange={setAwg} type="number" step={1} ariaLabel="AWG" />
            </Field>
          ) : (
            <Field label="工作电流（A）">
              <Input value={amp} onChange={setAmp} type="number" step={0.1} ariaLabel="电流" />
            </Field>
          )}
          <Field label="线路长度（m，单程）">
            <Input value={len} onChange={setLen} type="number" step={1} ariaLabel="线路长度" />
          </Field>
          <Field label="系统电压（V）">
            <Input value={volt} onChange={setVolt} type="number" step={1} ariaLabel="系统电压" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">AWG {result.selected.awg}</span>
            <span className="chip mono">{result.selected.mm2} mm²</span>
            <span className="chip mono">{result.selected.amp} A</span>
            <span className="chip mono">压降 {result.dropPct.toFixed(2)}%</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>线径</td><td className="mono">{result.selected.dia} mm</td></tr>
              <tr><td>截面积</td><td className="mono">{result.selected.mm2} mm²</td></tr>
              <tr><td>载流量</td><td className="mono">{result.selected.amp} A</td></tr>
              <tr><td>回路电阻</td><td className="mono">{result.resistance.toFixed(4)} Ω</td></tr>
              <tr><td>压降</td><td className="mono">{result.drop.toFixed(3)} V</td></tr>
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

      <Panel title="AWG 对照表（铜线，短时载流参考）">
        <table className="data-table">
          <thead>
            <tr><th>AWG</th><th>截面 mm²</th><th>线径 mm</th><th>载流量 A</th></tr>
          </thead>
          <tbody>
            {wires.map(w => (
              <tr key={w.awg}>
                <td className="mono">{w.awg}</td>
                <td className="mono">{w.mm2}</td>
                <td className="mono">{w.dia}</td>
                <td className="mono">{w.amp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>载流量按单根铜线、室温 30 °C、短时敷设估算，穿管或多根并行需打 0.7–0.8 折。</li>
          <li>压降 = I × ρ × 2L / S（铜 ρ = 0.0175 Ω·mm²/m），长距离供电建议控制在 3–5% 以内。</li>
          <li>车规与电力接线另有标准（如 UL1015、GB/T 4706），安全相关请以规范为准。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
