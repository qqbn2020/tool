import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const R_GAS = 8.31446261815324
const num = (text: string) => {
  const value = Number(text)
  return text.trim() === '' || !Number.isFinite(value) ? null : value
}

type Solve = 'p' | 'v' | 'n' | 't'

export default function IdealGasTool() {
  const [solve, setSolve] = useState<Solve>('p')
  const [pressure, setPressure] = useState('')
  const [volume, setVolume] = useState('22.4')
  const [moles, setMoles] = useState('1')
  const [temp, setTemp] = useState('273.15')
  const toast = useToast()

  const result = useMemo(() => {
    const p = num(pressure)
    const v = num(volume)
    const n = num(moles)
    const t = num(temp)
    if (solve === 'p') {
      if (v === null || n === null || t === null) return { ok: false as const, error: '求压强需要体积、物质的量与温度' }
      if (v <= 0 || n <= 0 || t <= 0) return { ok: false as const, error: '体积、物质的量与温度需为正值（温度用开尔文）' }
      return { ok: true as const, p: (n * R_GAS * t) / v, v, n, t, solve }
    }
    if (solve === 'v') {
      if (p === null || n === null || t === null) return { ok: false as const, error: '求体积需要压强、物质的量与温度' }
      if (p <= 0 || n <= 0 || t <= 0) return { ok: false as const, error: '输入需为正值' }
      return { ok: true as const, v: (n * R_GAS * t) / p, p, n, t, solve }
    }
    if (solve === 'n') {
      if (p === null || v === null || t === null) return { ok: false as const, error: '求物质的量需要压强、体积与温度' }
      if (p <= 0 || v <= 0 || t <= 0) return { ok: false as const, error: '输入需为正值' }
      return { ok: true as const, n: (p * v) / (R_GAS * t), p, v, t, solve }
    }
    if (p === null || v === null || n === null) return { ok: false as const, error: '求温度需要压强、体积与物质的量' }
    if (p <= 0 || v <= 0 || n <= 0) return { ok: false as const, error: '输入需为正值' }
    return { ok: true as const, t: (p * v) / (n * R_GAS), p, v, n, solve }
  }, [solve, pressure, volume, moles, temp])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const pv = result.p * result.v
    const lines: string[] = []
    lines.push('理想气体状态 PV = nRT（R = 8.314 J/(mol·K)）')
    lines.push(`压强 P = ${result.p.toFixed(4)} kPa`)
    lines.push(`体积 V = ${result.v.toFixed(4)} L`)
    lines.push(`物质的量 n = ${result.n.toFixed(4)} mol`)
    lines.push(`温度 T = ${result.t.toFixed(2)} K（${(result.t - 273.15).toFixed(2)} °C）`)
    lines.push('')
    lines.push(`PV = ${pv.toFixed(3)} kPa·L`)
    lines.push(`nRT = ${(result.n * R_GAS * result.t).toFixed(3)} J`)
    lines.push(`标准状况（273.15 K, 101.325 kPa）摩尔体积 22.414 L/mol，当前为 ${(result.v / result.n).toFixed(3)} L/mol`)
    lines.push(`气体密度（按摩尔质量 28.97 g/mol 空气）≈ ${(((result.p * 1000) * 0.02897) / (R_GAS * result.t)).toFixed(4)} kg/m³`)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="理想气体状态计算"
      description="PV=nRT 求压强、体积、物质的量或温度，输入缺一项即可求解，附摩尔体积与空气密度参考。"
    >
      <Panel title="求解目标">
        <Segmented
          value={solve}
          onChange={value => setSolve(value as Solve)}
          options={[
            { value: 'p', label: '压强 P' },
            { value: 'v', label: '体积 V' },
            { value: 'n', label: '物质的量 n' },
            { value: 't', label: '温度 T' },
          ]}
        />
      </Panel>

      <Panel title="已知量">
        <div className="grid2">
          {solve !== 'p' && (
            <Field label="压强 P（kPa）">
              <Input value={pressure} onChange={setPressure} type="number" step={0.01} ariaLabel="压强" />
            </Field>
          )}
          {solve !== 'v' && (
            <Field label="体积 V（L）">
              <Input value={volume} onChange={setVolume} type="number" step={0.01} ariaLabel="体积" />
            </Field>
          )}
          {solve !== 'n' && (
            <Field label="物质的量 n（mol）">
              <Input value={moles} onChange={setMoles} type="number" step={0.01} ariaLabel="物质的量" />
            </Field>
          )}
          {solve !== 't' && (
            <Field label="温度 T（K）" hint="摄氏度 + 273.15">
              <Input value={temp} onChange={setTemp} type="number" step={0.01} ariaLabel="温度" />
            </Field>
          )}
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">P {result.p.toFixed(3)} kPa</span>
            <span className="chip mono">V {result.v.toFixed(3)} L</span>
            <span className="chip mono">n {result.n.toFixed(3)} mol</span>
            <span className="chip mono">T {result.t.toFixed(1)} K</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>PV</td><td className="mono">{(result.p * result.v).toFixed(3)} kPa·L</td></tr>
              <tr><td>nRT</td><td className="mono">{(result.n * R_GAS * result.t).toFixed(3)} J</td></tr>
              <tr><td>摩尔体积</td><td className="mono">{(result.v / result.n).toFixed(3)} L/mol</td></tr>
              <tr><td>温度（°C）</td><td className="mono">{(result.t - 273.15).toFixed(2)} °C</td></tr>
              <tr><td>空气密度估算</td><td className="mono">{(((result.p * 1000) * 0.02897) / (R_GAS * result.t)).toFixed(4)} kg/m³</td></tr>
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
          <li>1 kPa·L = 1 J；R = 8.314 J/(mol·K) 与 kPa·L 单位匹配，无需额外换算。</li>
          <li>温度必须用开尔文，0 °C = 273.15 K；低温高压时真实气体偏离理想模型，需用范德华方程修正。</li>
          <li>标准状况（STP，0 °C、101.325 kPa）下 1 mol 气体体积为 22.414 L。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
