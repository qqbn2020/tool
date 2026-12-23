import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Range } from '../../shared/components/Controls'

const W = 720
const H = 420
const G = 9.81
const DT = 0.004

interface State {
  t1: number
  t2: number
  w1: number
  w2: number
}

const stepPhys = (state: State, m1: number, m2: number, l1: number, l2: number): State => {
  const { t1, t2, w1, w2 } = state
  const num1 = -G * (2 * m1 + m2) * Math.sin(t1) - m2 * G * Math.sin(t1 - 2 * t2) - 2 * Math.sin(t1 - t2) * m2 * (w2 * w2 * l2 + w1 * w1 * l1 * Math.cos(t1 - t2))
  const den1 = l1 * (2 * m1 + m2 - m2 * Math.cos(2 * t1 - 2 * t2))
  const a1 = num1 / den1
  const num2 = 2 * Math.sin(t1 - t2) * (w1 * w1 * l1 * (m1 + m2) + G * (m1 + m2) * Math.cos(t1) + w2 * w2 * l2 * m2 * Math.cos(t1 - t2))
  const den2 = l2 * (2 * m1 + m2 - m2 * Math.cos(2 * t1 - 2 * t2))
  const a2 = num2 / den2
  return { t1: t1 + w1 * DT, t2: t2 + w2 * DT, w1: w1 + a1 * DT, w2: w2 + a2 * DT }
}

export default function DoublePendulumTool() {
  const [m1, setM1] = useState(1)
  const [m2, setM2] = useState(1)
  const [l1, setL1] = useState(1)
  const [l2, setL2] = useState(1)
  const [angle, setAngle] = useState(80)
  const [running, setRunning] = useState(true)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stateRef = useRef<State>({ t1: 1.4, t2: 1.9, w1: 0, w2: 0 })
  const trailRef = useRef<{ x: number; y: number }[]>([])
  const rafRef = useRef<number | null>(null)
  const paramsRef = useRef({ m1, m2, l1, l2 })
  paramsRef.current = { m1, m2, l1, l2 }

  const draw = () => {
    const canvas = canvasRef.current
    const ctx = canvas ? canvas.getContext('2d') : null
    if (!ctx) return
    const state = stateRef.current
    const params = paramsRef.current
    const scale = 110
    const ox = W / 2
    const oy = 120
    const x1 = ox + params.l1 * scale * Math.sin(state.t1)
    const y1 = oy + params.l1 * scale * Math.cos(state.t1)
    const x2 = x1 + params.l2 * scale * Math.sin(state.t2)
    const y2 = y1 + params.l2 * scale * Math.cos(state.t2)

    ctx.fillStyle = '#0b1220'
    ctx.fillRect(0, 0, W, H)
    trailRef.current.push({ x: x2, y: y2 })
    if (trailRef.current.length > 900) trailRef.current.shift()
    trailRef.current.forEach((point, index) => {
      const alpha = index / trailRef.current.length
      ctx.fillStyle = 'rgba(56,189,248,' + (alpha * 0.7).toFixed(3) + ')'
      ctx.fillRect(point.x, point.y, 2, 2)
    })

    ctx.strokeStyle = '#64748b'
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.moveTo(ox, oy)
    ctx.lineTo(x1, y1)
    ctx.stroke()
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()

    ctx.fillStyle = '#38bdf8'
    ctx.beginPath()
    ctx.arc(x1, y1, 9, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#f472b6'
    ctx.beginPath()
    ctx.arc(x2, y2, 11, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#94a3b8'
    ctx.font = '12px system-ui, sans-serif'
    ctx.fillText('θ1 = ' + state.t1.toFixed(2) + ' rad   θ2 = ' + state.t2.toFixed(2) + ' rad', 16, H - 16)
  }

  useEffect(() => {
    const loop = () => {
      if (running) {
        const params = paramsRef.current
        for (let i = 0; i < 4; i += 1) {
          stateRef.current = stepPhys(stateRef.current, params.m1, params.m2, params.l1, params.l2)
        }
      }
      draw()
      rafRef.current = window.requestAnimationFrame(loop)
    }
    rafRef.current = window.requestAnimationFrame(loop)
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
    }
  }, [running])

  const reset = () => {
    stateRef.current = { t1: (angle * Math.PI) / 180, t2: (angle * Math.PI) / 180 + 0.6, w1: 0, w2: 0 }
    trailRef.current = []
  }

  return (
    <ToolLayout description="双摆运动演示：同一组参数下微小差异也会迅速分道扬镳，直观展示混沌对初值的敏感">
      <Panel title="参数">
        <div className="row" style={{ gap: 18, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="stack" style={{ gap: 6, minWidth: 140 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>摆球 1 质量 {m1}kg</span>
            <Range value={m1} onChange={setM1} min={0.5} max={4} step={0.5} ariaLabel="质量1" />
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 140 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>摆球 2 质量 {m2}kg</span>
            <Range value={m2} onChange={setM2} min={0.5} max={4} step={0.5} ariaLabel="质量2" />
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 140 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>摆长 1 {l1.toFixed(1)}m</span>
            <Range value={l1} onChange={setL1} min={0.5} max={1.5} step={0.1} ariaLabel="摆长1" />
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 140 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>摆长 2 {l2.toFixed(1)}m</span>
            <Range value={l2} onChange={setL2} min={0.5} max={1.5} step={0.1} ariaLabel="摆长2" />
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 140 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>初始角度 {angle}°</span>
            <Range value={angle} onChange={setAngle} min={20} max={170} step={5} ariaLabel="初始角度" />
          </div>
          <div className="row" style={{ gap: 8 }}>
            <Button onClick={() => setRunning((value) => !value)}>{running ? '暂停' : '继续'}</Button>
            <Button variant="ghost" onClick={reset}>重置</Button>
          </div>
        </div>
      </Panel>

      <Panel title="运动轨迹">
        <canvas ref={canvasRef} width={W} height={H} style={{ width: '100%', height: 'auto', borderRadius: 12 }} />
        <p className="faint" style={{ marginTop: 10, marginBottom: 0, fontSize: 12.5, lineHeight: 1.8 }}>
          双摆由拉格朗日方程得到的非线性微分方程描述，这里用 4 倍细分的时间步长做欧拉积分。
          把初始角度只改 0.5°，几秒后两条轨迹就会完全分开，这就是「蝴蝶效应」。
        </p>
      </Panel>
    </ToolLayout>
  )
}
