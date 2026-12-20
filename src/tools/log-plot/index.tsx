import { useEffect, useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'
import { compile } from '../../shared/lib/expr'
import styles from './log-plot.module.css'

type Mode = 'semilog' | 'loglog'

const PRESETS: { label: string; expr: string; mode: Mode; min: string; max: string }[] = [
  { label: '指数增长 2^x', expr: '2^x', mode: 'semilog', min: '0', max: '20' },
  { label: '幂律 x^3（双对数成直线）', expr: 'x^3', mode: 'loglog', min: '0.1', max: '100' },
  { label: '平方根 sqrt(x)', expr: 'sqrt(x)', mode: 'loglog', min: '0.1', max: '1000' },
  { label: 'e^(-x) 衰减', expr: 'exp(-x)', mode: 'semilog', min: '0', max: '10' },
]

export default function LogPlotTool() {
  const [expr, setExpr] = useState('2^x')
  const [mode, setMode] = useState<Mode>('semilog')
  const [xMin, setXMin] = useState('0')
  const [xMax, setXMax] = useState('20')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const compiled = useMemo(() => {
    try {
      return { fn: compile(expr, ['x']), error: '' }
    } catch (err) {
      return { fn: null, error: err instanceof Error ? err.message : '表达式有误' }
    }
  }, [expr])

  const samples = useMemo(() => {
    const from = Number(xMin)
    const to = Number(xMax)
    if (!compiled.fn || !Number.isFinite(from) || !Number.isFinite(to) || to <= from) return { points: [] as [number, number][], error: 'x 范围无效' }
    if (mode === 'loglog' && from <= 0) return { points: [] as [number, number][], error: '双对数坐标要求 x > 0' }
    const points: [number, number][] = []
    const total = 2400
    const logFrom = Math.log10(from)
    const logTo = Math.log10(to)
    for (let index = 0; index <= total; index++) {
      const ratio = index / total
      const x = mode === 'loglog' ? 10 ** (logFrom + (logTo - logFrom) * ratio) : from + (to - from) * ratio
      try {
        const y = compiled.fn({ x })
        points.push(Number.isFinite(y) && y > 0 ? [x, y] : [x, Number.NaN])
      } catch {
        points.push([x, Number.NaN])
      }
    }
    return { points, error: '' }
  }, [compiled, xMin, xMax, mode])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const width = canvas.clientWidth || 640
    const height = 420
    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)

    const style = getComputedStyle(canvas)
    const gridColor = style.getPropertyValue('--border').trim() || '#e5e7eb'
    const axisColor = style.getPropertyValue('--text-muted').trim() || '#9ca3af'
    const lineColor = style.getPropertyValue('--accent').trim() || '#4f46e5'
    const padding = { left: 54, right: 16, top: 18, bottom: 30 }
    const plotWidth = width - padding.left - padding.right
    const plotHeight = height - padding.top - padding.bottom

    const from = Number(xMin)
    const to = Number(xMax)
    const usable = samples.points.filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))
    if (!compiled.fn || sampleValid(from, to) === false || usable.length === 0) {
      ctx.fillStyle = axisColor
      ctx.font = '13px system-ui, sans-serif'
      ctx.fillText(samples.error || '当前范围内没有正值点（对数坐标只画 y > 0）', padding.left, height / 2)
      return
    }

    const minLogY = Math.floor(Math.log10(Math.min(...usable.map(([, y]) => y))))
    const maxLogY = Math.ceil(Math.log10(Math.max(...usable.map(([, y]) => y))))
    const spanLogY = Math.max(1, maxLogY - minLogY)
    const useLogX = mode === 'loglog'
    const minLogX = useLogX ? Math.log10(from) : 0
    const maxLogX = useLogX ? Math.log10(to) : 1
    const px = (x: number) => padding.left + ((useLogX ? Math.log10(x) : (x - from) / (to - from)) - minLogX) / (maxLogX - minLogX) * plotWidth
    const py = (y: number) => padding.top + plotHeight - ((Math.log10(y) - minLogY) / spanLogY) * plotHeight

    ctx.lineWidth = 1
    ctx.strokeStyle = gridColor
    ctx.fillStyle = axisColor
    ctx.font = '11px ui-monospace, monospace'
    for (let power = minLogY; power <= maxLogY; power++) {
      const y = py(10 ** power)
      ctx.beginPath()
      ctx.moveTo(padding.left, y)
      ctx.lineTo(width - padding.right, y)
      ctx.stroke()
      ctx.fillText(`1e${power}`, 6, y + 4)
    }
    const xTick = (value: number) => {
      const x = px(value)
      if (x < padding.left - 1 || x > width - padding.right + 1) return
      ctx.beginPath()
      ctx.moveTo(x, padding.top)
      ctx.lineTo(x, height - padding.bottom)
      ctx.stroke()
      ctx.fillText(useLogX ? `1e${Math.round(Math.log10(value))}` : String(Number(value.toFixed(2))), x - 12, height - 10)
    }
    if (useLogX) {
      for (let power = Math.ceil(minLogX); power <= Math.floor(maxLogX); power++) xTick(10 ** power)
    } else {
      const steps = 8
      for (let index = 0; index <= steps; index++) xTick(from + ((to - from) * index) / steps)
    }

    ctx.strokeStyle = axisColor
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(padding.left, padding.top)
    ctx.lineTo(padding.left, height - padding.bottom)
    ctx.lineTo(width - padding.right, height - padding.bottom)
    ctx.stroke()

    ctx.strokeStyle = lineColor
    ctx.lineWidth = 1.8
    ctx.lineJoin = 'round'
    ctx.beginPath()
    let started = false
    for (const [x, y] of samples.points) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        started = false
        continue
      }
      const cx = px(x)
      const cy = py(y)
      if (cy < padding.top - 200 || cy > height) {
        started = false
        continue
      }
      if (!started) {
        ctx.moveTo(cx, cy)
        started = true
      } else ctx.lineTo(cx, cy)
    }
    ctx.stroke()

    ctx.fillStyle = axisColor
    ctx.font = '12px system-ui, sans-serif'
    ctx.fillText(mode === 'loglog' ? '双对数：x、y 都是 10 的幂次' : '半对数：y 轴为 10 的幂次', padding.left + 4, padding.top + 14)
  }, [samples, compiled, mode, xMin, xMax])

  return (
    <ToolLayout title="对数坐标绘图" description="指数关系画成直线、幂律关系在双对数下也成直线，这就是选对数坐标的理由">
      <Panel title="函数">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="y = f(x)" hint="支持 sin、ln、exp、sqrt、^ 等">
            <Input value={expr} onChange={setExpr} placeholder="2^x" ariaLabel="函数表达式" />
          </Field>
          <Field label="x 最小" inline>
            <Input value={xMin} onChange={setXMin} ariaLabel="x 最小值" />
          </Field>
          <Field label="x 最大" inline>
            <Input value={xMax} onChange={setXMax} ariaLabel="x 最大值" />
          </Field>
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'semilog', label: '半对数（y）' },
              { value: 'loglog', label: '双对数（x、y）' },
            ]}
          />
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="chip"
              onClick={() => {
                setExpr(preset.expr)
                setMode(preset.mode)
                setXMin(preset.min)
                setXMax(preset.max)
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>
        {compiled.error && <p className={styles.error}>{compiled.error}</p>}
        {!compiled.error && samples.error && <p className={styles.error}>{samples.error}</p>}
      </Panel>

      <Panel title="图像">
        <div className={styles.canvasWrap}>
          <canvas ref={canvasRef} className={styles.canvas} />
        </div>
        <p className="faint" style={{ marginTop: 10 }}>
          对数坐标只画 y &gt; 0 的部分；函数值跨越多个数量级时，线性坐标会把小值全压成一条贴底的线。
        </p>
      </Panel>
    </ToolLayout>
  )
}

const sampleValid = (from: number, to: number): boolean => Number.isFinite(from) && Number.isFinite(to) && to > from
