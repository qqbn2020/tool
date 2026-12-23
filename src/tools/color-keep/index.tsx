import { useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Range, Segmented } from '../../shared/components/Controls'

export default function ColorKeepTool() {
  const [size, setSize] = useState(60)
  const [mode, setMode] = useState<'keep' | 'gray'>('keep')
  const [loaded, setLoaded] = useState(false)
  const [hint, setHint] = useState('先上传一张图片')

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const baseRef = useRef<ImageData | null>(null)
  const maskRef = useRef<Float32Array | null>(null)
  const drawingRef = useRef(false)
  const widthRef = useRef(0)
  const heightRef = useRef(0)

  const apply = (cx: number, cy: number) => {
    const canvas = canvasRef.current
    const base = baseRef.current
    const mask = maskRef.current
    if (!canvas || !base || !mask) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const radius = size / 2
    const left = Math.max(0, Math.floor(cx - radius))
    const right = Math.min(canvas.width - 1, Math.ceil(cx + radius))
    const top = Math.max(0, Math.floor(cy - radius))
    const bottom = Math.min(canvas.height - 1, Math.ceil(cy + radius))
    const target = mode === 'keep' ? 1 : 0
    for (let y = top; y <= bottom; y += 1) {
      for (let x = left; x <= right; x += 1) {
        const dx = x - cx
        const dy = y - cy
        if (dx * dx + dy * dy > radius * radius) continue
        const index = y * canvas.width + x
        mask[index] = target
        const offset = index * 4
        const gray = base.data[offset] * 0.299 + base.data[offset + 1] * 0.587 + base.data[offset + 2] * 0.114
        base.data[offset] = base.data[offset] * mask[index] + gray * (1 - mask[index])
        base.data[offset + 1] = base.data[offset + 1] * mask[index] + gray * (1 - mask[index])
        base.data[offset + 2] = base.data[offset + 2] * mask[index] + gray * (1 - mask[index])
      }
    }
    ctx.putImageData(base, 0, 0)
  }

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    const base = baseRef.current
    if (!canvas || !base) return null
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    }
  }

  const down = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const p = point(event)
    if (!p) return
    drawingRef.current = true
    apply(p.x, p.y)
  }

  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return
    const p = point(event)
    if (!p) return
    apply(p.x, p.y)
  }

  const up = () => {
    drawingRef.current = false
  }

  const onFile = (file: File | null) => {
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      const maxWidth = 1100
      const scale = Math.min(1, maxWidth / img.naturalWidth)
      const width = Math.round(img.naturalWidth * scale)
      const height = Math.round(img.naturalHeight * scale)
      canvas.width = width
      canvas.height = height
      widthRef.current = width
      heightRef.current = height
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0, width, height)
      const data = ctx.getImageData(0, 0, width, height)
      for (let i = 0; i < data.data.length; i += 4) {
        const gray = data.data[i] * 0.299 + data.data[i + 1] * 0.587 + data.data[i + 2] * 0.114
        data.data[i] = gray
        data.data[i + 1] = gray
        data.data[i + 2] = gray
      }
      ctx.putImageData(data, 0, 0)
      baseRef.current = data
      maskRef.current = new Float32Array(width * height)
      setLoaded(true)
      setHint('用鼠标在需要保留彩色的地方涂抹')
    }
    img.src = url
  }

  const reset = () => {
    const canvas = canvasRef.current
    const base = baseRef.current
    const mask = maskRef.current
    if (!canvas || !base || !mask) return
    baseRef.current = null
    maskRef.current = null
    const ctx = canvas.getContext('2d')
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height)
    setLoaded(false)
    setHint('先上传一张图片')
  }

  const save = () => {
    const canvas = canvasRef.current
    if (!canvas || !loaded) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = '局部留色.png'
    link.click()
  }

  return (
    <ToolLayout description="把照片整体压成黑白，再用画笔把想强调的部分刷回彩色，做出「局部留色」的视觉对比">
      <Panel title="操作">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <input type="file" accept="image/*" onChange={(event) => onFile(event.target.files ? event.target.files[0] : null)} aria-label="选择图片" />
          <Segmented value={mode} onChange={(value) => setMode(value)} options={[{ value: 'keep', label: '恢复彩色' }, { value: 'gray', label: '擦回黑白' }]} />
          <div className="stack" style={{ gap: 6, minWidth: 170 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>笔刷 {size / 2}px</span>
            <Range value={size} onChange={setSize} min={10} max={200} ariaLabel="笔刷大小" />
          </div>
          <Button variant="ghost" onClick={reset}>重新选择</Button>
          <Button onClick={save} disabled={!loaded}>导出 PNG</Button>
        </div>
        <p className="faint" style={{ marginTop: 10, marginBottom: 0, fontSize: 12.5 }}>{hint}</p>
      </Panel>

      <Panel title="画布">
        <canvas
          ref={canvasRef}
          width={900}
          height={600}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerLeave={up}
          style={{ width: '100%', height: 'auto', borderRadius: 12, border: '1px solid var(--border)', background: '#0f172a', touchAction: 'none', cursor: 'crosshair' }}
        />
      </Panel>
    </ToolLayout>
  )
}
