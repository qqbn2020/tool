import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select } from '../../shared/components/Controls'

const WHEELS: Array<{ value: string; label: string; diameter: number }> = [
  { value: '700x25', label: '700×25C（公路）', diameter: 0.672 },
  { value: '700x28', label: '700×28C（公路）', diameter: 0.678 },
  { value: '700x32', label: '700×32C（砾石）', diameter: 0.686 },
  { value: '700x38', label: '700×38C（砾石）', diameter: 0.698 },
  { value: '650bx47', label: '650B×47（全地形）', diameter: 0.677 },
  { value: '26', label: '26 英寸（山地）', diameter: 0.660 },
  { value: '275', label: '27.5 英寸（山地）', diameter: 0.700 },
  { value: '29', label: '29 英寸（山地）', diameter: 0.736 },
  { value: '20', label: '20 英寸（折叠 / 小轮）', diameter: 0.508 },
]

const CHAINS = [50, 52, 34, 36, 39, 42]
const CASSETTES = [11, 12, 13, 14, 15, 16, 17, 19, 21, 23, 25, 28, 32, 34, 36, 42, 46, 50, 52]
const CADENCES = [60, 70, 80, 90, 100, 110]

const round = (value: number, digits = 2) => Number(value.toFixed(digits))

export default function BikeGearTool() {
  const [chainring, setChainring] = useState('50')
  const [cog, setCog] = useState('17')
  const [wheel, setWheel] = useState('700x25')
  const [cadence, setCadence] = useState('90')

  const wheelInfo = WHEELS.find(item => item.value === wheel) ?? WHEELS[0]

  const result = useMemo(() => {
    const ring = Math.max(1, Number(chainring) || 50)
    const sprocket = Math.max(1, Number(cog) || 17)
    const rpm = Math.max(1, Number(cadence) || 90)
    const ratio = ring / sprocket
    const development = Math.PI * wheelInfo.diameter * ratio
    return {
      ratio,
      development,
      speed: (development * rpm * 60) / 1000,
      rpm,
      perHour: development * rpm * 60 / 1000,
    }
  }, [chainring, cog, wheelInfo, cadence])

  const table = useMemo(() => {
    const ring = Math.max(1, Number(chainring) || 50)
    const rpm = Math.max(1, Number(cadence) || 90)
    return CASSETTES.map(sprocket => {
      const ratio = ring / sprocket
      const development = Math.PI * wheelInfo.diameter * ratio
      return { sprocket, ratio, development, speed: (development * rpm * 60) / 1000 }
    })
  }, [chainring, cadence, wheelInfo])

  return (
    <ToolLayout description="算自行车齿比、踩一圈前进距离与各踏频下的速度；换飞轮时对照整张表可快速看出哪一档更省力。">
      <Panel title="参数">
        <div className="grid2">
          <Field label="牙盘齿数">
            <Select
              value={chainring}
              onChange={setChainring}
              options={CHAINS.map(item => ({ value: String(item), label: `${item}T` }))}
            />
          </Field>
          <Field label="飞轮齿数">
            <Select value={cog} onChange={setCog} options={CASSETTES.map(item => ({ value: String(item), label: `${item}T` }))} />
          </Field>
          <Field label="轮径">
            <Select value={wheel} onChange={setWheel} options={WHEELS.map(item => ({ value: item.value, label: item.label }))} />
          </Field>
          <Field label="踏频 (rpm)">
            <Input value={cadence} onChange={setCadence} type="number" min={30} max={160} step={5} />
          </Field>
        </div>
        <div className="faint" style={{ marginTop: 8 }}>
          当前轮径按外胎外径 ≈ {round(wheelInfo.diameter * 1000, 0)} mm 估算，实际受胎压与磨损影响。
        </div>
      </Panel>

      <Panel title="结果">
        <table className="data-table">
          <tbody>
            <tr>
              <td>齿比（牙盘 ÷ 飞轮）</td>
              <td className="mono" style={{ textAlign: 'right' }}>{round(result.ratio)}</td>
            </tr>
            <tr>
              <td>踩一圈前进（发展距离）</td>
              <td className="mono" style={{ textAlign: 'right' }}>{round(result.development, 3)} m</td>
            </tr>
            <tr>
              <td>踏频 {result.rpm} rpm 时的速度</td>
              <td className="mono" style={{ textAlign: 'right' }}>{round(result.speed, 1)} km/h</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title={`${chainring}T 牙盘 · 各飞轮齿比与速度`}>
        <table className="data-table">
          <thead>
            <tr>
              <th>飞轮</th>
              <th>齿比</th>
              <th>每圈前进</th>
              <th>速度 (km/h)</th>
            </tr>
          </thead>
          <tbody>
            {table.map(row => (
              <tr key={row.sprocket} className={String(row.sprocket) === cog ? 'mono' : undefined}>
                <td className="mono">{row.sprocket}T</td>
                <td className="mono">{round(row.ratio)}</td>
                <td className="mono">{round(row.development, 3)} m</td>
                <td className="mono">{round(row.speed, 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="faint" style={{ marginTop: 8 }}>
          速度按 {cadence} rpm 计算：踏频 × 每圈前进 × 60 ÷ 1000。常见踏频对照：{CADENCES.join(' / ')} rpm。
        </div>
      </Panel>
    </ToolLayout>
  )
}
