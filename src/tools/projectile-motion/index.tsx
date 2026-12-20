import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'noair' | 'air'

export default function ProjectileMotionTool() {
  const [speed, setSpeed] = useState('20')
  const [angle, setAngle] = useState('45')
  const [height, setHeight] = useState('0')
  const [g, setG] = useState('9.81')
  const [mode, setMode] = useState<Mode>('noair')
  const toast = useToast()

  const result = useMemo(() => {
    const v0 = Number(speed)
    const deg = Number(angle)
    const h0 = Number(height)
    const gv = Number(g)
    if (![v0, deg, h0, gv].every(Number.isFinite)) return { ok: false as const, error: '请输入有效数值' }
    if (v0 <= 0) return { ok: false as const, error: '初速度需大于 0' }
    if (gv <= 0) return { ok: false as const, error: '重力加速度需大于 0' }
    const rad = (deg * Math.PI) / 180
    const vx = v0 * Math.cos(rad)
    const vy = v0 * Math.sin(rad)
    const tUp = vy / gv
    const maxH = h0 + (vy * vy) / (2 * gv)
    const tFly = (vy + Math.sqrt(vy * vy + 2 * gv * h0)) / gv
    const range = vx * tFly
    const impactVy = -(vy - gv * tFly)
    const impactV = Math.hypot(vx, impactVy)
    const impactAngle = (Math.atan2(Math.abs(impactVy), Math.abs(vx)) * 180) / Math.PI
    return {
      ok: true as const,
      vx, vy, tUp, maxH, tFly, range, impactV, impactAngle,
      apexDist: vx * tUp,
    }
  }, [speed, angle, height, g])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`初速度 ${speed} m/s，发射角 ${angle}°，起始高度 ${height} m，g = ${g} m/s²`)
    lines.push('')
    lines.push(`水平速度 vx = ${result.vx.toFixed(3)} m/s`)
    lines.push(`竖直速度 vy = ${result.vy.toFixed(3)} m/s`)
    lines.push(`上升时间 = ${result.tUp.toFixed(3)} s`)
    lines.push(`最高点高度 = ${result.maxH.toFixed(3)} m（水平距离 ${result.apexDist.toFixed(2)} m）`)
    lines.push(`总飞行时间 = ${result.tFly.toFixed(3)} s`)
    lines.push(`水平射程 = ${result.range.toFixed(3)} m`)
    lines.push(`落地速度 = ${result.impactV.toFixed(3)} m/s，落地角 ${result.impactAngle.toFixed(1)}°`)
    if (mode === 'air') lines.push('')
    if (mode === 'air') lines.push('注意：以上为真空模型，计入空气阻力后射程通常减少 10–50%，弹道也不再对称。')
    return lines.join('\n')
  }, [result, speed, angle, height, g, mode])

  return (
    <ToolLayout
      title="抛体运动计算"
      description="按初速度、发射角与起始高度算射程、最高点、飞行时间与落地速度（真空模型）。"
    >
      <Panel title="模型">
        <Segmented
          value={mode}
          onChange={value => setMode(value as Mode)}
          options={[
            { value: 'noair', label: '真空模型' },
            { value: 'air', label: '真空 + 空气阻力提示' },
          ]}
        />
      </Panel>

      <Panel title="参数">
        <div className="grid2">
          <Field label="初速度（m/s）">
            <Input value={speed} onChange={setSpeed} type="number" step={0.1} ariaLabel="初速度" />
          </Field>
          <Field label="发射角（°）" hint="0 为水平，90 为竖直向上">
            <Input value={angle} onChange={setAngle} type="number" step={1} ariaLabel="发射角" />
          </Field>
          <Field label="起始高度（m）">
            <Input value={height} onChange={setHeight} type="number" step={0.1} ariaLabel="起始高度" />
          </Field>
          <Field label="重力加速度 g（m/s²）" hint="地球 9.81，月球 1.62，火星 3.71">
            <Input value={g} onChange={setG} type="number" step={0.01} ariaLabel="重力加速度" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <table className="data-table">
            <tbody>
              <tr><td>水平速度 vx</td><td className="mono">{result.vx.toFixed(3)} m/s</td></tr>
              <tr><td>竖直速度 vy</td><td className="mono">{result.vy.toFixed(3)} m/s</td></tr>
              <tr><td>上升时间</td><td className="mono">{result.tUp.toFixed(3)} s</td></tr>
              <tr><td>最高点高度</td><td className="mono">{result.maxH.toFixed(3)} m</td></tr>
              <tr><td>总飞行时间</td><td className="mono">{result.tFly.toFixed(3)} s</td></tr>
              <tr><td>水平射程</td><td className="mono">{result.range.toFixed(3)} m</td></tr>
              <tr><td>落地速度</td><td className="mono">{result.impactV.toFixed(3)} m/s</td></tr>
              <tr><td>落地角</td><td className="mono">{result.impactAngle.toFixed(1)}°</td></tr>
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="文本结果"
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
        <ResultBox value={text} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>水平射程公式：R = vx · t，其中 t = (vy + √(vy² + 2gh₀)) / g，起始高度为 0 时退化为 2vx·vy/g。</li>
          <li>同一初速度下 45° 射程最大（无起始高度、无空气阻力时），30° 与 60° 射程相同。</li>
          <li>本工具为真空模型，真实弹道受空气阻力影响明显，高速小质量物体偏差更大。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
