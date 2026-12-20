import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const E24 = [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1]

const nearestE24 = (value: number) => {
  if (value <= 0) return 0
  const exp = Math.floor(Math.log10(value))
  const base = value / 10 ** exp
  for (const candidate of E24) if (candidate >= base - 1e-9) return candidate * 10 ** exp
  return 10 * 10 ** exp
}

const fmtOhm = (value: number) => {
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)} MΩ`
  if (value >= 1e3) return `${(value / 1e3).toFixed(2)} kΩ`
  return `${value.toFixed(2)} Ω`
}

export default function LedResistorTool() {
  const [supply, setSupply] = useState('12')
  const [forward, setForward] = useState('2.0')
  const [current, setCurrent] = useState('20')
  const [count, setCount] = useState('1')
  const toast = useToast()

  const result = useMemo(() => {
    const vs = Number(supply)
    const vf = Number(forward)
    const i = Number(current) / 1000
    const n = Math.max(1, Math.round(Number(count) || 1))
    if (!Number.isFinite(vs) || !Number.isFinite(vf) || !Number.isFinite(i)) return { ok: false as const, error: '请输入有效数值' }
    if (i <= 0) return { ok: false as const, error: '工作电流需大于 0' }
    const drop = vs - n * vf
    if (drop <= 0) return { ok: false as const, error: `电源电压不足以点亮 ${n} 颗串联 LED（需 > ${(n * vf).toFixed(2)} V）` }
    const exact = drop / i
    const picked = nearestE24(exact)
    const actualCurrent = drop / picked
    const power = drop * actualCurrent
    const wattage = power < 0.125 ? '1/8 W' : power < 0.25 ? '1/4 W' : power < 0.5 ? '1/2 W' : power < 1 ? '1 W' : power < 2 ? '2 W' : '3 W 以上'
    return { ok: true as const, vs, vf, n, i, drop, exact, picked, actualCurrent, power, wattage, series: n }
  }, [supply, forward, current, count])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`电源 ${result.vs} V，${result.n} 颗 LED 串联，单颗压降 ${result.vf} V，目标电流 ${(result.i * 1000).toFixed(1)} mA`)
    lines.push(`电阻需承受压降：${result.drop.toFixed(3)} V`)
    lines.push(`理论阻值：${result.exact.toFixed(1)} Ω`)
    lines.push(`选用 E24 标称：${fmtOhm(result.picked)}`)
    lines.push(`实际电流：${(result.actualCurrent * 1000).toFixed(2)} mA`)
    lines.push(`电阻功耗：${result.power.toFixed(3)} W，建议 ${result.wattage}`)
    lines.push(`电阻上损耗功率占比：${((result.power / (result.vs * result.i)) * 100).toFixed(1)}%`)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="LED 限流电阻计算"
      description="按电源电压、LED 正向压降、工作电流与串联颗数计算限流电阻，并吸附到 E24 标称值、给出功率选型。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="电源电压（V）">
            <Input value={supply} onChange={setSupply} type="number" step={0.1} ariaLabel="电源电压" />
          </Field>
          <Field label="LED 正向压降（V）" hint="红 1.8–2.1、蓝白 3.0–3.4">
            <Input value={forward} onChange={setForward} type="number" step={0.05} ariaLabel="正向压降" />
          </Field>
          <Field label="工作电流（mA）" hint="指示用 5–20 mA">
            <Input value={current} onChange={setCurrent} type="number" step={1} ariaLabel="工作电流" />
          </Field>
          <Field label="串联颗数">
            <Input value={count} onChange={setCount} type="number" min={1} step={1} ariaLabel="串联颗数" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{fmtOhm(result.picked)}</span>
            <span className="chip mono">{(result.actualCurrent * 1000).toFixed(1)} mA</span>
            <span className="chip mono">{result.wattage}</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>需降压</td><td className="mono">{result.drop.toFixed(3)} V</td></tr>
              <tr><td>理论阻值</td><td className="mono">{result.exact.toFixed(1)} Ω</td></tr>
              <tr><td>E24 标称</td><td className="mono">{fmtOhm(result.picked)}</td></tr>
              <tr><td>实际电流</td><td className="mono">{(result.actualCurrent * 1000).toFixed(2)} mA</td></tr>
              <tr><td>电阻功耗</td><td className="mono">{result.power.toFixed(3)} W</td></tr>
              <tr><td>电源总功耗</td><td className="mono">{(result.vs * result.i).toFixed(3)} W</td></tr>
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
          <li>公式：R = (V电源 − n × Vf) / I；实际电流 I实际 = (V电源 − n × Vf) / R选。</li>
          <li>电阻选大一点电流偏小、LED 更暗但更安全；选小会过流烧灯，尽量取 E24 中偏大的值。</li>
          <li>多颗 LED 建议串联而非并联，串联可共用一颗电阻且电流一致。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
