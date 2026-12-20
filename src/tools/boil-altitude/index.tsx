import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select } from '../../shared/components/Controls'

const UNITS: Array<{ value: 'm' | 'ft'; label: string }> = [
  { value: 'm', label: '米' },
  { value: 'ft', label: '英尺' },
]

// 国际标准大气：h < 11000m 时用气压公式，气压单位 kPa
const pressureAt = (altitudeMeters: number) => {
  const p0 = 101.325
  if (altitudeMeters < 11000) return p0 * Math.pow(1 - (2.25577e-5 * altitudeMeters), 5.25588)
  return 22.632 * Math.exp(-(altitudeMeters - 11000) / 6341.6)
}

// Antoine 方程近似（水，0–100°C 区间扩展），返回摄氏度
const boilingPoint = (pressureKpa: number) => {
  const p = Math.max(0.6, pressureKpa)
  const a = 8.07131
  const b = 1730.63
  const c = 233.426
  const logP = Math.log10(p * 7.50062) // kPa → mmHg
  return b / (a - logP) - c
}

const FOODS: Array<{ name: string; minutes: number; note: string }> = [
  { name: '意面（al dente）', minutes: 9, note: '每上升 300m 约多 1 分钟' },
  { name: '白米饭（普通锅）', minutes: 18, note: '高海拔需延长并加盖' },
  { name: '鸡蛋（全熟）', minutes: 10, note: '沸点低于 90°C 时蛋白难凝固' },
  { name: '土豆块', minutes: 20, note: '切小块可缩短时间' },
  { name: '豆类（已泡）', minutes: 60, note: '建议高压锅' },
  { name: '青菜', minutes: 3, note: '影响较小，注意口感变韧' },
]

export default function BoilAltitudeTool() {
  const [altitude, setAltitude] = useState('1500')
  const [unit, setUnit] = useState<'m' | 'ft'>('m')

  const result = useMemo(() => {
    const raw = Math.max(0, Number(altitude) || 0)
    const meters = unit === 'm' ? raw : raw * 0.3048
    const pressure = pressureAt(meters)
    const boiling = boilingPoint(pressure)
    const drop = 100 - boiling
    const factor = 100 / Math.max(60, boiling)
    return { meters, pressure, boiling, drop, factor }
  }, [altitude, unit])

  const rows = FOODS.map(food => ({
    ...food,
    adjusted: Math.round(food.minutes * (1 + (result.drop / 100) * 1.6)),
  }))

  return (
    <ToolLayout title="海拔沸点与煮食" description="海拔越高气压越低，水的沸点随之下降，煮食时间要相应延长；按国际标准大气公式与 Antoine 方程估算。">
      <Panel title="海拔">
        <div className="grid2">
          <Field label="海拔高度">
            <Input value={altitude} onChange={setAltitude} type="number" min={0} step={50} />
          </Field>
          <Field label="单位">
            <Select value={unit} onChange={value => setUnit(value as 'm' | 'ft')} options={UNITS} />
          </Field>
        </div>
      </Panel>

      <Panel title="结果">
        <table className="data-table">
          <tbody>
            <tr>
              <td>海拔</td>
              <td className="mono" style={{ textAlign: 'right' }}>{result.meters.toFixed(0)} m</td>
            </tr>
            <tr>
              <td>大气压</td>
              <td className="mono" style={{ textAlign: 'right' }}>{result.pressure.toFixed(1)} kPa（{Math.round((result.pressure / 101.325) * 100)}% 标准大气压）</td>
            </tr>
            <tr>
              <td>水的沸点</td>
              <td className="mono" style={{ textAlign: 'right' }}>{result.boiling.toFixed(1)} °C</td>
            </tr>
            <tr>
              <td>比海平面低</td>
              <td className="mono" style={{ textAlign: 'right' }}>{result.drop.toFixed(1)} °C</td>
            </tr>
            <tr>
              <td>建议延长比例</td>
              <td className="mono" style={{ textAlign: 'right' }}>约 {Math.round((result.factor - 1) * 100)}%</td>
            </tr>
          </tbody>
        </table>
        {result.boiling < 90 && (
          <div className="faint" style={{ marginTop: 8 }}>
            沸点低于 90°C 时，普通锅很难把食物彻底煮熟，建议用高压锅；蛋类、豆类尤其明显。
          </div>
        )}
      </Panel>

      <Panel title="常见食材调整">
        <table className="data-table">
          <thead>
            <tr>
              <th>食材</th>
              <th>海平面时间</th>
              <th>此海拔建议</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.name}>
                <td>{row.name}</td>
                <td className="mono">{row.minutes} 分钟</td>
                <td className="mono">{row.adjusted} 分钟</td>
                <td className="faint">{row.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="常见地点海拔">
        <table className="data-table">
          <thead>
            <tr>
              <th>地点</th>
              <th>海拔</th>
              <th>沸点约</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['海平面', 0],
              ['昆明', 1890],
              ['西宁', 2260],
              ['拉萨', 3650],
              ['珠峰大本营', 5200],
            ].map(([name, height]) => {
              const meters = Number(height)
              const pressure = pressureAt(meters)
              return (
                <tr key={String(name)}>
                  <td>{name}</td>
                  <td className="mono">{meters} m</td>
                  <td className="mono">{boilingPoint(pressure).toFixed(1)} °C</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
