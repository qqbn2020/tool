import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

const roundedRect = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) => {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + width - r, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + r)
  ctx.lineTo(x + width, y + height - r)
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
  ctx.lineTo(x + r, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

export default function ImageRoundTool() {
  const [source, setSource] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [shape, setShape] = useState<'rounded' | 'circle'>('rounded')
  const [radius, setRadius] = useState(24)
  const [border, setBorder] = useState(0)
  const [borderColor, setBorderColor] = useState('#ffffff')
  const [padding, setPadding] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const toast = useToast()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !source) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const pad = Math.max(0, padding)
    const width = source.naturalWidth + pad * 2
    const height = source.naturalHeight + pad * 2
    canvas.width = width
    canvas.height = height
    ctx.clearRect(0, 0, width, height)
    ctx.save()
    const r = shape === 'circle' ? Math.min(source.naturalWidth, source.naturalHeight) / 2 : radius
    if (shape === 'circle') {
      const size = Math.min(source.naturalWidth, source.naturalHeight)
      const sx = (source.naturalWidth - size) / 2
      const sy = (source.naturalHeight - size) / 2
      ctx.beginPath()
      ctx.arc(pad + size / 2, pad + size / 2, size / 2, 0, Math.PI * 2)
      ctx.closePath()
      ctx.clip()
      ctx.drawImage(source, sx, sy, size, size, pad, pad, size, size)
      ctx.restore()
      if (border > 0) {
        ctx.save()
        ctx.strokeStyle = borderColor
        ctx.lineWidth = border
        ctx.beginPath()
        ctx.arc(pad + size / 2, pad + size / 2, size / 2 - border / 2, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }
      return
    }

    roundedRect(ctx, pad, pad, source.naturalWidth, source.naturalHeight, r)
    ctx.clip()
    ctx.drawImage(source, pad, pad)
    ctx.restore()
    if (border > 0) {
      ctx.save()
      roundedRect(ctx, pad + border / 2, pad + border / 2, source.naturalWidth - border, source.naturalHeight - border, Math.max(0, r - border / 2))
      ctx.strokeStyle = borderColor
      ctx.lineWidth = border
      ctx.stroke()
      ctx.restore()
    }
  }, [source, shape, radius, border, borderColor, padding])

  const onFile = (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast('请选择图片文件', 'error')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setSource(img)
      setFileName(file.name)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => toast('图片读取失败', 'error')
    img.src = url
  }

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas || !source) return
    canvas.toBlob(blob => {
      if (!blob) return
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `${(fileName || 'image').replace(/\.[^.]+$/, '')}-round.png`
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 2000)
      toast('已导出 PNG', 'success')
    }, 'image/png')
  }

  return (
    <ToolLayout description="给图片加圆角或裁成圆形，可选描边与透明边距，导出带 alpha 的 PNG；适合做头像、图标与卡片配图。">
      <Panel title="图片">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
          <label className="chip" style={{ cursor: 'pointer' }}>
            选择图片
            <input
              type="file"
              accept="image/*"
              onChange={event => onFile(event.target.files?.[0])}
              style={{ display: 'none' }}
            />
          </label>
          <span className="faint">{source ? `${fileName} · ${source.naturalWidth}×${source.naturalHeight}` : '尚未选择图片'}</span>
        </div>
      </Panel>

      <Panel title="样式">
        <Field label="形状">
          <Segmented
            value={shape}
            onChange={value => setShape(value as 'rounded' | 'circle')}
            options={[
              { value: 'rounded', label: '圆角矩形' },
              { value: 'circle', label: '圆形裁切' },
            ]}
          />
        </Field>
        {shape === 'rounded' && (
          <Field label={`圆角半径 ${radius}px`}>
            <Range value={radius} onChange={setRadius} min={0} max={200} step={1} ariaLabel="圆角半径" />
          </Field>
        )}
        <div className="grid2">
          <Field label={`描边宽度 ${border}px`}>
            <Range value={border} onChange={setBorder} min={0} max={40} step={1} ariaLabel="描边宽度" />
          </Field>
          <Field label={`透明留白 ${padding}px`}>
            <Range value={padding} onChange={setPadding} min={0} max={80} step={1} ariaLabel="透明留白" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="描边颜色">
            <div className="row" style={{ gap: 8 }}>
              <input
                type="color"
                value={borderColor}
                onChange={event => setBorderColor(event.target.value)}
                style={{ width: 44, height: 34, border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', background: 'transparent' }}
              />
              <Input value={borderColor} onChange={setBorderColor} placeholder="#ffffff" />
            </div>
          </Field>
          <Field label="导出">
            <Button onClick={download} disabled={!source}>下载 PNG</Button>
          </Field>
        </div>
      </Panel>

      <Panel title="预览">
        <div
          style={{
            padding: 16,
            borderRadius: 'var(--radius-md)',
            background:
              'repeating-conic-gradient(var(--surface-3) 0% 25%, var(--surface-2) 0% 50%) 50% / 20px 20px',
            textAlign: 'center',
            minHeight: 200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <canvas
            ref={canvasRef}
            style={{ maxWidth: '100%', height: 'auto', display: source ? 'block' : 'none' }}
          />
          {!source && <span className="faint">选择图片后可在这里预览，棋盘格表示透明区域</span>}
        </div>
      </Panel>
    </ToolLayout>
  )
}
