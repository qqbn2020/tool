import { useEffect, useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented } from '../../shared/components/Controls'
import { compile } from '../../shared/lib/expr'
import styles from './polar-plot.module.css'

type Mode = 'polar' | 'param'

const PRESETS: { label: string; mode: Mode; r?: string; x?: string; y?: string; max?: string }[] = [
  { label: '玫瑰线 r=cos(3θ)', mode: 'polar', r: 'cos(3theta)', max: '6.2832' },
  { label: '心形线 r=1−sin(θ)', mode: 'polar', r: '1-sin(theta)', max: '6.2832' },
  { label: '阿基米德螺线 r=θ/6', mode: 'polar', r: 'theta/6', max: '25.1327' },
  { label: '利萨如 x=sin(3t), y=cos(2t)', mode: 'param', x: 'sin(3t)', y: 'cos(2t)', max: '6.2832' },
  { label: '摆线 x=t−sin t, y=1−cos t', mode: 'param', x: 't-sin(t)', y: '1-cos(t)', max: '12.5664' },
]

export default function PolarPlotTool() {
  const [mode, setMode] = useState<Mode>('polar')
  const [radiusExpr, setRadiusExpr] = useState('cos(3*theta)')
  const [xExpr, setXExpr] = useState('sin(3*t)')
  const [yExpr, setYExpr] = useState('cos(2*t)')
  const [tMax, setTMax] = useState('6.2832')
  const [tMin, setTMin] = useState('0')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const compiled = useMemo(() => {
    try {
      if (mode === 'polar') return { radius: compile(radiusExpr, ['theta', 't']), error: '' }
      return { x: compile(xExpr, ['t', 'theta']), y: compile(yExpr, ['t', 'theta']), error: '' }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '表达式有误' }
    }
  }, [mode, radiusExpr, xExpr, yExpr])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || compiled.error) return
    const width = canvas.clientWidth || 640
    const height = 420
    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, width, height)

    const from = Number(tMin)
    const to = Number(tMax)
    if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return

    const samples = 4000
    const points: [number, number][] = []
    for (let index = 0; index <= samples; index++) {
      const t = from + ((to - from) * index) / samples
      try {
        if (mode === 'polar') {
          const evaluate = (compiled as { radius: ReturnType<typeof compile> }).radius
          const r = evaluate({ theta: t, t })
          points.push([r * Math.cos(t), r * Math.sin(t)])
        } else {
          const fn = compiled as { x: ReturnType<typeof compile>; y: ReturnType<typeof compile> }
          points.push([fn.x({ t, theta: t }), fn.y({ t, theta: t })])
        }
      } catch {
        points.push([Number.NaN, Number.NaN])
      }
    }

    const finite = points.filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))
    if (finite.length === 0) return
    let minX = Math.min(...finite.map(([x]) => x))
    let maxX = Math.max(...finite.map(([x]) => x))
    let minY = Math.min(...finite.map(([, y]) => y))
    let maxY = Math.max(...finite.map(([, y]) => y))
    if (mode === 'polar' && from <= 0 && to >= Math.PI * 2) {
      // 极坐标整圈时保证原点居中可见
      const extent = Math.max(Math.abs(minX), Math.abs(maxX), Math.abs(minY), Math.abs(maxY))
      minX = -extent
      maxX = extent
      minY = -extent
      maxY = extent
    }
    const spanX = maxX - minX || 1
    const spanY = maxY - minY || 1
    const unit = Math.max(spanX / width, spanY / height) * 1.1
    const centerX = (minX + maxX) / 2
    const centerY = (minY + maxY) / 2
    const toPx = (x: number) => width / 2 + (x - centerX) / unit
    const toPy = (y: number) => height / 2 - (y - centerY) / unit

    const computed = getComputedStyle(canvas)
    const gridColor = computed.getPropertyValue('--border').trim() || '#e5e7eb'
    const axisColor = computed.getPropertyValue('--text-muted').trim() || '#9ca3af'
    const lineColor = computed.getPropertyValue('--accent').trim() || '#4f46e5'

    const niceStep = (span: number) => {
      const rough = span / 8
      const magnitude = Math.pow(10, Math.floor(Math.log10(rough)))
      const normalized = rough / magnitude
      const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10
      return step * magnitude
    }
    const step = niceStep(unit * Math.min(width, height))

    ctx.lineWidth = 1
    ctx.strokeStyle = gridColor
    ctx.fillStyle = axisColor
    ctx.font = '11px ui-monospace, monospace'
    const leftX = centerX - (width / 2) * unit
    const rightX = centerX + (width / 2) * unit
    const bottomY = centerY - (height / 2) * unit
    const topY = centerY + (height / 2) * unit

    for (let x = Math.ceil(leftX / step) * step; x <= rightX; x += step) {
      const px = toPx(x)
      ctx.beginPath()
      ctx.moveTo(px, 0)
      ctx.lineTo(px, height)
      ctx.stroke()
      if (Math.abs(x) > step / 1000) ctx.fillText(String(Number(x.toFixed(2))), px + 3, height - 4)
    }
    for (let y = Math.ceil(bottomY / step) * step; y <= topY; y += step) {
      const py = toPy(y)
      ctx.beginPath()
      ctx.moveTo(0, py)
      ctx.lineTo(width, py)
      ctx.stroke()
      if (Math.abs(y) > step / 1000) ctx.fillText(String(Number(y.toFixed(2))), 4, py - 3)
    }

    ctx.strokeStyle = axisColor
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(0, toPy(0))
    ctx.lineTo(width, toPy(0))
    ctx.moveTo(toPx(0), 0)
    ctx.lineTo(toPx(0), height)
    ctx.stroke()

    ctx.strokeStyle = lineColor
    ctx.lineWidth = 1.8
    ctx.lineJoin = 'round'
    ctx.beginPath()
    let started = false
    for (const [x, y] of points) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        started = false
        continue
      }
      const px = toPx(x)
      const py = toPy(y)
      if (!started) {
        ctx.moveTo(px, py)
        started = true
      } else ctx.lineTo(px, py)
    }
    ctx.stroke()
  }, [compiled, mode, tMin, tMax])

  const apply = (preset: (typeof PRESETS)[number]) => {
    setMode(preset.mode)
    if (preset.r) setRadiusExpr(preset.r)
    if (preset.x) setXExpr(preset.x)
    if (preset.y) setYExpr(preset.y)
    if (preset.max) setTMax(preset.max)
    setTMin('0')
  }

  return (
    <ToolLayout title="极坐标与参数方程绘图" description="r(θ) 或 x(t)、y(t) 随手写，玫瑰线、心形线、利萨如曲线即时出图">
      <Panel
        title="曲线类型"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'polar', label: '极坐标 r(θ)' },
              { value: 'param', label: '参数方程' },
            ]}
          />
        }
      >
        {mode === 'polar' ? (
          <Field label="半径 r 关于 theta 的表达式" hint="变量用 theta（也可写 t），常数 pi / e">
            <Input value={radiusExpr} onChange={setRadiusExpr} ariaLabel="极坐标半径表达式" placeholder="例如 1+cos(theta)" />
          </Field>
        ) : (
          <div className="row" style={{ gap: 14, flexWrap: 'wrap' }}>
            <Field label="x(t)" inline>
              <Input value={xExpr} onChange={setXExpr} ariaLabel="x 表达式" placeholder="sin(3t)" />
            </Field>
            <Field label="y(t)" inline>
              <Input value={yExpr} onChange={setYExpr} ariaLabel="y 表达式" placeholder="cos(2t)" />
            </Field>
          </div>
        )}
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', marginTop: 12, alignItems: 'flex-end' }}>
          <Field label={mode === 'polar' ? 'θ 起始' : 't 起始'} inline>
            <Input value={tMin} onChange={setTMin} ariaLabel="起始参数" />
          </Field>
          <Field label={mode === 'polar' ? 'θ 结束' : 't 结束'} hint="整圈约 6.2832" inline>
            <Input value={tMax} onChange={setTMax} ariaLabel="结束参数" />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
          {PRESETS.map((preset) => (
            <Button key={preset.label} variant="ghost" onClick={() => apply(preset)}>
              {preset.label}
            </Button>
          ))}
        </div>
        {compiled.error && <div className={styles.error}>{compiled.error}</div>}
      </Panel>

      <Panel title="图像">
        <div className={styles.canvasWrap}>
          <canvas ref={canvasRef} className={styles.canvas} />
        </div>
        <p className="faint" style={{ marginTop: 8 }}>
          极坐标按 x = r·cos θ、y = r·sin θ 逐点采样 4000 个点；θ 覆盖整圈时原点会自动居中，方便看对称性。
        </p>
      </Panel>
    </ToolLayout>
  )
}
