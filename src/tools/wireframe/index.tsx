import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'

type ShapeType = 'button' | 'input' | 'text' | 'image' | 'card' | 'circle' | 'divider' | 'checkbox' | 'heading'

interface Shape {
  id: number
  type: ShapeType
  x: number
  y: number
  w: number
  h: number
  label: string
}

const W = 1000
const H = 620

const PALETTE: { type: ShapeType; label: string; w: number; h: number }[] = [
  { type: 'button', label: '按钮', w: 120, h: 40 },
  { type: 'input', label: '输入框', w: 220, h: 40 },
  { type: 'heading', label: '标题', w: 200, h: 34 },
  { type: 'text', label: '文本行', w: 220, h: 18 },
  { type: 'image', label: '图片', w: 160, h: 110 },
  { type: 'card', label: '卡片', w: 220, h: 140 },
  { type: 'circle', label: '头像', w: 72, h: 72 },
  { type: 'divider', label: '分割线', w: 240, h: 6 },
  { type: 'checkbox', label: '勾选', w: 130, h: 26 },
]

const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

const drawShape = (ctx: CanvasRenderingContext2D, shape: Shape, active: boolean) => {
  ctx.save()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = '#94a3b8'
  ctx.fillStyle = '#f1f5f9'
  ctx.font = '13px system-ui, sans-serif'
  ctx.textBaseline = 'middle'
  if (shape.type === 'button') {
    roundRect(ctx, shape.x, shape.y, shape.w, shape.h, 8)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#334155'
    ctx.textAlign = 'center'
    ctx.fillText(shape.label, shape.x + shape.w / 2, shape.y + shape.h / 2)
  } else if (shape.type === 'input') {
    roundRect(ctx, shape.x, shape.y, shape.w, shape.h, 6)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#94a3b8'
    ctx.textAlign = 'left'
    ctx.fillText(shape.label, shape.x + 12, shape.y + shape.h / 2)
  } else if (shape.type === 'heading') {
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 20px system-ui, sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(shape.label, shape.x, shape.y + shape.h / 2)
  } else if (shape.type === 'text') {
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.moveTo(shape.x, shape.y + shape.h / 2)
    ctx.lineTo(shape.x + shape.w, shape.y + shape.h / 2)
    ctx.stroke()
  } else if (shape.type === 'image') {
    ctx.fillStyle = '#eef2f7'
    ctx.fillRect(shape.x, shape.y, shape.w, shape.h)
    ctx.strokeRect(shape.x, shape.y, shape.w, shape.h)
    ctx.beginPath()
    ctx.moveTo(shape.x, shape.y)
    ctx.lineTo(shape.x + shape.w, shape.y + shape.h)
    ctx.moveTo(shape.x + shape.w, shape.y)
    ctx.lineTo(shape.x, shape.y + shape.h)
    ctx.stroke()
  } else if (shape.type === 'card') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(shape.x, shape.y, shape.w, shape.h)
    ctx.strokeRect(shape.x, shape.y, shape.w, shape.h)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillRect(shape.x + 12, shape.y + 14, 40, 40)
    ctx.fillStyle = '#cbd5e1'
    ctx.fillRect(shape.x + 64, shape.y + 18, shape.w - 80, 10)
    ctx.fillRect(shape.x + 64, shape.y + 36, shape.w - 110, 8)
    ctx.fillRect(shape.x + 12, shape.y + 68, shape.w - 24, 8)
    ctx.fillRect(shape.x + 12, shape.y + 84, shape.w - 50, 8)
  } else if (shape.type === 'circle') {
    ctx.beginPath()
    ctx.arc(shape.x + shape.w / 2, shape.y + shape.h / 2, Math.min(shape.w, shape.h) / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  } else if (shape.type === 'divider') {
    ctx.strokeStyle = '#cbd5e1'
    ctx.beginPath()
    ctx.moveTo(shape.x, shape.y + shape.h / 2)
    ctx.lineTo(shape.x + shape.w, shape.y + shape.h / 2)
    ctx.stroke()
  } else {
    ctx.strokeRect(shape.x, shape.y, 16, 16)
    ctx.fillStyle = '#475569'
    ctx.textAlign = 'left'
    ctx.fillText(shape.label, shape.x + 24, shape.y + 8)
  }
  if (active) {
    ctx.strokeStyle = '#6366f1'
    ctx.lineWidth = 2
    ctx.setLineDash([5, 4])
    ctx.strokeRect(shape.x - 4, shape.y - 4, shape.w + 8, shape.h + 8)
  }
  ctx.restore()
}

export default function WireframeTool() {
  const [shapes, setShapes] = useState<Shape[]>([])
  const [active, setActive] = useState<ShapeType | null>(null)
  const [selected, setSelected] = useState<number | null>(null)
  const [label, setLabel] = useState('按钮')

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const dragRef = useRef<{ id: number; dx: number; dy: number } | null>(null)
  const shapesRef = useRef<Shape[]>([])
  shapesRef.current = shapes

  const render = () => {
    const canvas = canvasRef.current
    const ctx = canvas ? canvas.getContext('2d') : null
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = '#f1f5f9'
    ctx.lineWidth = 1
    for (let x = 0; x < W; x += 40) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, H)
      ctx.stroke()
    }
    for (let y = 0; y < H; y += 40) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(W, y)
      ctx.stroke()
    }
    shapesRef.current.forEach((shape) => drawShape(ctx, shape, shape.id === selected))
  }

  useEffect(() => {
    render()
  })

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
    }
  }

  const hitTest = (x: number, y: number) => {
    for (let i = shapesRef.current.length - 1; i >= 0; i -= 1) {
      const shape = shapesRef.current[i]
      if (x >= shape.x && x <= shape.x + shape.w && y >= shape.y && y <= shape.y + shape.h) return shape
    }
    return null
  }

  const down = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const p = point(event)
    const hit = hitTest(p.x, p.y)
    if (hit) {
      setSelected(hit.id)
      setActive(null)
      dragRef.current = { id: hit.id, dx: p.x - hit.x, dy: p.y - hit.y }
      return
    }
    if (active) {
      const preset = PALETTE.filter((item) => item.type === active)[0]
      const id = Date.now()
      setShapes((prev) => [...prev, { id, type: active, x: p.x - preset.w / 2, y: p.y - preset.h / 2, w: preset.w, h: preset.h, label }])
      setSelected(id)
      return
    }
    setSelected(null)
  }

  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const p = point(event)
    setShapes((prev) => prev.map((shape) => (shape.id === drag.id ? { ...shape, x: p.x - drag.dx, y: p.y - drag.dy } : shape)))
  }

  const up = () => {
    dragRef.current = null
  }

  const removeSelected = () => {
    if (selected === null) return
    setShapes((prev) => prev.filter((shape) => shape.id !== selected))
    setSelected(null)
  }

  const save = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = '线框图.png'
    link.click()
  }

  return (
    <ToolLayout description="拖几张方框快速摆出界面线框图：按钮、输入框、卡片、图片占位随手加，导出 PNG 交差">
      <Panel title="组件">
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {PALETTE.map((item) => (
            <button
              key={item.type}
              type="button"
              className="chip"
              onClick={() => { setActive(item.type); setLabel(item.label) }}
              style={{ cursor: 'pointer', borderColor: active === item.type ? 'var(--accent)' : undefined, color: active === item.type ? 'var(--accent)' : undefined }}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="row" style={{ gap: 10, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            aria-label="文字内容"
            placeholder="组件里的文字"
            style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)', width: 220 }}
          />
          <Button variant="ghost" onClick={removeSelected} disabled={selected === null}>删除选中</Button>
          <Button variant="ghost" onClick={() => { setShapes([]); setSelected(null) }}>清空</Button>
          <Button onClick={save}>导出 PNG</Button>
          <span className="chip">{active ? '点画布放置：' + label : '点组件选择后再点画布放置'}</span>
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
        <p className="faint" style={{ marginTop: 10, marginBottom: 0, fontSize: 12.5 }}>
          选中已有组件后可拖动位置，虚线框表示当前选中；改好组件文字再放置即可。
        </p>
      </Panel>
    </ToolLayout>
  )
}
