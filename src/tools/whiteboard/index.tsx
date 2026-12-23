import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Range, Segmented } from '../../shared/components/Controls'

const W = 1100
const H = 620

export default function WhiteboardTool() {
  const [color, setColor] = useState('#1f2937')
  const [size, setSize] = useState(4)
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen')
  const [grid, setGrid] = useState<'off' | 'on'>('off')

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef(false)
  const lastRef = useRef({ x: 0, y: 0 })
  const historyRef = useRef<string[]>([])

  const paintBackground = (ctx: CanvasRenderingContext2D, withGrid: boolean) => {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)
    if (!withGrid) return
    ctx.strokeStyle = '#eef2f7'
    ctx.lineWidth = 1
    for (let x = 0; x <= W; x += 24) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, H)
      ctx.stroke()
    }
    for (let y = 0; y <= H; y += 24) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(W, y)
      ctx.stroke()
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas ? canvas.getContext('2d') : null
    if (!ctx) return
    paintBackground(ctx, grid === 'on')
  }, [grid])

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
    }
  }

  const snapshot = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    historyRef.current.push(canvas.toDataURL())
    if (historyRef.current.length > 15) historyRef.current.shift()
  }

  const down = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current ? canvasRef.current.getContext('2d') : null
    if (!ctx) return
    snapshot()
    drawingRef.current = true
    lastRef.current = point(event)
    const p = point(event)
    ctx.beginPath()
    ctx.fillStyle = tool === 'eraser' ? '#ffffff' : color
    ctx.arc(p.x, p.y, size / 2, 0, Math.PI * 2)
    ctx.fill()
  }

  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return
    const canvas = canvasRef.current
    const ctx = canvas ? canvas.getContext('2d') : null
    if (!ctx) return
    const p = point(event)
    ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color
    ctx.lineWidth = size
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(lastRef.current.x, lastRef.current.y)
    ctx.lineTo(p.x, p.y)
    ctx.stroke()
    lastRef.current = p
  }

  const up = () => {
    drawingRef.current = false
  }

  const undo = () => {
    const canvas = canvasRef.current
    const ctx = canvas ? canvas.getContext('2d') : null
    const last = historyRef.current.pop()
    if (!canvas || !ctx || !last) return
    const img = new Image()
    img.onload = () => {
      ctx.clearRect(0, 0, W, H)
      ctx.drawImage(img, 0, 0)
    }
    img.src = last
  }

  const clear = () => {
    const ctx = canvasRef.current ? canvasRef.current.getContext('2d') : null
    if (!ctx) return
    snapshot()
    paintBackground(ctx, grid === 'on')
  }

  const save = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = '白板.png'
    link.click()
  }

  return (
    <ToolLayout description="随手涂鸦与讲解白板，画笔、橡皮、参考网格、撤销与导出 PNG 都在一个页面里">
      <Panel title="工具">
        <div className="row" style={{ gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Segmented value={tool} onChange={(value) => setTool(value)} options={[{ value: 'pen', label: '画笔' }, { value: 'eraser', label: '橡皮' }]} />
          <div className="row" style={{ gap: 8, alignItems: 'center' }}>
            {['#1f2937', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => { setColor(item); setTool('pen') }}
                aria-label={'颜色 ' + item}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 8,
                  background: item,
                  border: color === item ? '2px solid var(--accent)' : '1px solid var(--border)',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 160 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>笔宽 {size}px</span>
            <Range value={size} onChange={setSize} min={1} max={40} ariaLabel="笔宽" />
          </div>
          <Segmented value={grid} onChange={(value) => setGrid(value)} options={[{ value: 'off', label: '纯白' }, { value: 'on', label: '网格' }]} />
          <div className="row" style={{ gap: 8 }}>
            <Button variant="ghost" onClick={undo}>撤销</Button>
            <Button variant="ghost" onClick={clear}>清空</Button>
            <Button onClick={save}>导出 PNG</Button>
          </div>
        </div>
      </Panel>

      <Panel title="画布">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerLeave={up}
          style={{ width: '100%', height: 'auto', borderRadius: 12, border: '1px solid var(--border)', touchAction: 'none', cursor: 'crosshair' }}
        />
      </Panel>
    </ToolLayout>
  )
}
