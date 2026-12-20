import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Solve = 'power' | 'torque' | 'speed'
const num = (text: string) => {
  const value = Number(text)
  return text.trim() === '' || !Number.isFinite(value) ? null : value
}

export default function TorquePowerTool() {
  const [solve, setSolve] = useState<Solve>('power')
  const [torque, setTorque] = useState('10')
  const [rpm, setRpm] = useState('1450')
  const [power, setPower] = useState('')
  const [efficiency, setEfficiency] = useState('85')
  const toast = useToast()

  const result = useMemo(() => {
    const t = num(torque)
    const n = num(rpm)
    const p = num(power)
    const eff = Math.min(100, Math.max(1, Number(efficiency) || 85)) / 100
    if (solve === 'power') {
      if (t === null || n === null) return { ok: false as const, error: '求功率需要扭矩与转速' }
      if (t < 0 || n < 0) return { ok: false as const, error: '扭矩与转速需为非负数' }
      return { ok: true as const, torque: t, speed: n, power: (t * n * 2 * Math.PI) / 60 / 1000, eff }
    }
    if (solve === 'torque') {
      if (p === null || n === null) return { ok: false as const, error: '求扭矩需要功率与转速' }
      if (p < 0 || n <= 0) return { ok: false as const, error: '转速需大于 0' }
      return { ok: true as const, torque: (p * 1000 * 60) / (2 * Math.PI * n), speed: n, power: p, eff }
    }
    if (p === null || t === null) return { ok: false as const, error: '求转速需要功率与扭矩' }
    if (t <= 0) return { ok: false as const, error: '扭矩需大于 0' }
    return { ok: true as const, torque: t, speed: (p * 1000 * 60) / (2 * Math.PI * t), power: p, eff }
  }, [solve, torque, rpm, power, efficiency])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`扭矩 T = ${result.torque.toFixed(3)} N·m`)
    lines.push(`转速 n = ${result.speed.toFixed(1)} rpm`)
    lines.push(`功率 P = ${result.power.toFixed(4)} kW（${(result.power * 1000).toFixed(1)} W）`)
    lines.push(`折算马力：${((result.power * 1000) / 735.5).toFixed(3)} hp（米制）`)
    lines.push('')
    lines.push(`按效率 ${(result.eff * 100).toFixed(0)}% 计，轴功率需求 ${(result.power / result.eff).toFixed(4)} kW`)
    lines.push(`1 分钟内做功：${(result.power * 60).toFixed(2)} kJ`)
    lines.push(`角速度：${((result.speed * 2 * Math.PI) / 60).toFixed(3)} rad/s`)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="力矩与功率换算"
      description="功率 P = T·n/9550（kW、N·m、rpm），已知任意两项求第三项，附效率折算与马力换算。"
    >
      <Panel title="求解目标">
        <Segmented
          value={solve}
          onChange={value => setSolve(value as Solve)}
          options={[
            { value: 'power', label: '功率 P' },
            { value: 'torque', label: '扭矩 T' },
            { value: 'speed', label: '转速 n' },
          ]}
        />
      </Panel>

      <Panel title="已知量">
        <div className="grid2">
          {solve !== 'torque' && (
            <Field label="扭矩 T（N·m）">
              <Input value={torque} onChange={setTorque} type="number" step={0.1} ariaLabel="扭矩" />
            </Field>
          )}
          {solve !== 'speed' && (
            <Field label="转速 n（rpm）">
              <Input value={rpm} onChange={setRpm} type="number" step={1} ariaLabel="转速" />
            </Field>
          )}
          {solve !== 'power' && (
            <Field label="功率 P（kW）">
              <Input value={power} onChange={setPower} type="number" step={0.01} ariaLabel="功率" />
            </Field>
          )}
          <Field label="传动效率（%）">
            <Input value={efficiency} onChange={setEfficiency} type="number" min={1} max={100} ariaLabel="传动效率" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.power.toFixed(3)} kW</span>
            <span className="chip mono">{result.torque.toFixed(2)} N·m</span>
            <span className="chip mono">{result.speed.toFixed(0)} rpm</span>
            <span className="chip mono">{((result.power * 1000) / 735.5).toFixed(2)} hp</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>功率（W）</td><td className="mono">{(result.power * 1000).toFixed(1)}</td></tr>
              <tr><td>角速度</td><td className="mono">{((result.speed * 2 * Math.PI) / 60).toFixed(3)} rad/s</td></tr>
              <tr><td>所需输入功率</td><td className="mono">{(result.power / result.eff).toFixed(4)} kW</td></tr>
              <tr><td>每分钟做功</td><td className="mono">{(result.power * 60).toFixed(2)} kJ</td></tr>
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
          <li>实用公式：P(kW) = T(N·m) × n(rpm) / 9550，等价于 P = Tω。</li>
          <li>电机选型要按负载扭矩留 1.2–1.5 倍余量，并核对启动扭矩与堵转电流。</li>
          <li>1 米制马力 = 735.5 W，1 英制马力 = 745.7 W，换算时注意区分。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
