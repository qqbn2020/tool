import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const num = (text: string) => {
  const value = Number(text)
  return text.trim() === '' || !Number.isFinite(value) ? null : value
}

type Mode = 'dc' | 'ac'

export default function OhmsLawTool() {
  const [voltage, setVoltage] = useState('12')
  const [current, setCurrent] = useState('')
  const [resistance, setResistance] = useState('')
  const [power, setPower] = useState('')
  const [mode, setMode] = useState<Mode>('dc')
  const toast = useToast()

  const result = useMemo(() => {
    const v = num(voltage)
    const i = num(current)
    const r = num(resistance)
    const p = num(power)
    const known = [v, i, r, p].filter(x => x !== null).length
    if (known < 2) return { ok: false as const, error: '至少填写两个量（电压 / 电流 / 电阻 / 功率）' }
    let V = v
    let I = i
    let R = r
    let P = p
    // 以功率参与的组合优先补齐
    if (V !== null && I !== null) {
      R = R ?? V / I
      P = P ?? V * I
    } else if (V !== null && R !== null) {
      I = I ?? V / R
      P = P ?? (V * V) / R
    } else if (I !== null && R !== null) {
      V = V ?? I * R
      P = P ?? I * I * R
    } else if (P !== null && V !== null) {
      I = I ?? P / V
      R = R ?? (V * V) / P
    } else if (P !== null && I !== null) {
      V = V ?? P / I
      R = R ?? P / (I * I)
    } else if (P !== null && R !== null) {
      I = I ?? Math.sqrt(P / R)
      V = V ?? Math.sqrt(P * R)
    }
    if (V === null || I === null || R === null || P === null) return { ok: false as const, error: '组合无法求解，请检查输入' }
    if (R === 0 && mode === 'dc') return { ok: false as const, error: '电阻为 0 时电流无穷大，请检查' }
    const energy = mode === 'ac' ? P * 0.9 : P
    return { ok: true as const, V, I, R, P, energy, known }
  }, [voltage, current, resistance, power, mode])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push('欧姆定律结果')
    lines.push(`电压 U = ${result.V.toFixed(4)} V`)
    lines.push(`电流 I = ${result.I.toFixed(4)} A（${(result.I * 1000).toFixed(2)} mA）`)
    lines.push(`电阻 R = ${result.R.toFixed(4)} Ω（${(result.R / 1000).toFixed(3)} kΩ）`)
    lines.push(`功率 P = ${result.P.toFixed(4)} W`)
    lines.push('')
    lines.push(`24 小时耗电：${((result.P * 24) / 1000).toFixed(3)} kWh`)
    lines.push(`按 0.6 元/度：${(((result.P * 24) / 1000) * 0.6).toFixed(2)} 元/天`)
    if (mode === 'ac') lines.push(`交流感性负载按功率因数 0.9 计，有功约 ${result.energy.toFixed(3)} W`)
    lines.push('')
    lines.push('选用电阻时功率至少留 2 倍余量：' + `${(result.P * 2).toFixed(2)} W 以上`)
    return lines.join('\n')
  }, [result, mode])

  return (
    <ToolLayout
      title="欧姆定律与电功率"
      description="填写电压、电流、电阻、功率中任意两项，自动补齐其余；同时给出耗电量与电阻功率余量建议。"
    >
      <Panel title="已知量（至少两项）">
        <div className="grid2">
          <Field label="电压 U（V）">
            <Input value={voltage} onChange={setVoltage} type="number" step={0.01} ariaLabel="电压" />
          </Field>
          <Field label="电流 I（A）">
            <Input value={current} onChange={setCurrent} type="number" step={0.001} ariaLabel="电流" />
          </Field>
          <Field label="电阻 R（Ω）">
            <Input value={resistance} onChange={setResistance} type="number" step={0.01} ariaLabel="电阻" />
          </Field>
          <Field label="功率 P（W）">
            <Input value={power} onChange={setPower} type="number" step={0.01} ariaLabel="功率" />
          </Field>
          <Field label="电路类型">
            <Segmented
              value={mode}
              onChange={value => setMode(value as Mode)}
              options={[
                { value: 'dc', label: '直流' },
                { value: 'ac', label: '交流' },
              ]}
            />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
        <div className="faint" style={{ marginTop: 8, fontSize: 13 }}>
          提示：清空某个输入框即视为未知，例如只填电压 12、电阻 10 即可求电流与功率。
        </div>
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.V.toFixed(3)} V</span>
            <span className="chip mono">{result.I.toFixed(4)} A</span>
            <span className="chip mono">{result.R.toFixed(2)} Ω</span>
            <span className="chip mono">{result.P.toFixed(3)} W</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>电流（mA）</td><td className="mono">{(result.I * 1000).toFixed(2)}</td></tr>
              <tr><td>电阻（kΩ）</td><td className="mono">{(result.R / 1000).toFixed(4)}</td></tr>
              <tr><td>24 小时耗电</td><td className="mono">{((result.P * 24) / 1000).toFixed(4)} kWh</td></tr>
              <tr><td>电费（0.6 元/度）</td><td className="mono">{(((result.P * 24) / 1000) * 0.6).toFixed(2)} 元/天</td></tr>
              <tr><td>电阻额定功率建议</td><td className="mono">≥ {(result.P * 2).toFixed(2)} W</td></tr>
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
          <li>直流公式：U = IR，P = UI = I²R = U²/R；交流为有效值口径，功率因数按 0.9 粗算。</li>
          <li>电阻实际耗散功率超过额定的 50% 会明显发热，建议按计算功率的 2 倍以上选型。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
