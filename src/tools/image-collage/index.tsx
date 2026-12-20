import { useCallback, useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, Select } from '../../shared/components/Controls'

interface Loaded {
  name: string
  element: HTMLImageElement
  url: string
}

/** 等比缩放后居中裁切，保证格子被填满且不变形 */
function drawCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight)
  const drawWidth = image.naturalWidth * scale
  const drawHeight = image.naturalHeight * scale
  ctx.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight)
}

export default function ImageCollageTool() {
  const [images, setImages] = useState<Loaded[]>([])
  const [columns, setColumns] = useState('3')
  const [gap, setGap] = useState(12)
  const [background, setBackground] = useState('#0f172a')
  const [width, setWidth] = useState('1200')
  const [radius, setRadius] = useState(8)
  const [ratio, setRatio] = useState('1')
  const [error, setError] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const imagesRef = useRef<Loaded[]>([])

  useEffect(() => {
    imagesRef.current = images
  }, [images])

  useEffect(() => {
    return () => {
      for (const item of imagesRef.current) URL.revokeObjectURL(item.url)
    }
  }, [])

  const onFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setError('')
    const loaded: Loaded[] = []
    for (const file of Array.from(files).slice(0, 24)) {
      if (!file.type.startsWith('image/')) continue
      const url = URL.createObjectURL(file)
      const element = new Image()
      element.src = url
      try {
        await element.decode()
        loaded.push({ name: file.name, element, url })
      } catch {
        URL.revokeObjectURL(url)
      }
    }
    if (loaded.length === 0) {
      setError('没有读到可用图片（支持 PNG / JPG / WebP / GIF 首帧）')
      return
    }
    setImages((prev) => [...prev, ...loaded].slice(0, 24))
  }

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const cols = Math.max(1, Math.min(8, Number(columns) || 3))
    const totalWidth = Math.max(200, Math.min(4000, Number(width) || 1200))
    const rows = Math.ceil(images.length / cols)
    const cellW = (totalWidth - gap * (cols - 1)) / cols
    const aspect = Number(ratio) || 1
    const cellH = cellW / aspect
    const totalHeight = images.length === 0 ? 320 : rows * cellH + gap * (rows - 1)

    canvas.width = totalWidth
    canvas.height = Math.round(totalHeight)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = background
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    if (images.length === 0) {
      ctx.fillStyle = 'rgba(148,163,184,0.9)'
      ctx.font = '18px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('选择图片后会在这里拼图', totalWidth / 2, totalHeight / 2)
      return
    }

    images.forEach((item, index) => {
      const row = Math.floor(index / cols)
      const col = index % cols
      const x = col * (cellW + gap)
      const y = row * (cellH + gap)
      ctx.save()
      if (radius > 0) {
        const r = Math.min(radius, cellW / 2, cellH / 2)
        ctx.beginPath()
        ctx.moveTo(x + r, y)
        ctx.lineTo(x + cellW - r, y)
        ctx.quadraticCurveTo(x + cellW, y, x + cellW, y + r)
        ctx.lineTo(x + cellW, y + cellH - r)
        ctx.quadraticCurveTo(x + cellW, y + cellH, x + cellW - r, y + cellH)
        ctx.lineTo(x + r, y + cellH)
        ctx.quadraticCurveTo(x, y + cellH, x, y + cellH - r)
        ctx.lineTo(x, y + r)
        ctx.quadraticCurveTo(x, y, x + r, y)
        ctx.closePath()
        ctx.clip()
      }
      drawCover(ctx, item.element, x, y, cellW, cellH)
      ctx.restore()
    })
  }, [images, columns, gap, background, width, radius, ratio])

  useEffect(() => {
    draw()
  }, [draw])

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas || images.length === 0) return
    const link = document.createElement('a')
    link.download = `collage-${Date.now()}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  const clear = () => {
    for (const item of images) URL.revokeObjectURL(item.url)
    setImages([])
  }

  return (
    <ToolLayout
      title="图片网格拼图"
      description="多图按列数拼成一张网格图：等比裁切填满格子、不变形，间距与圆角可调，输出 PNG"
    >
      <Panel title="选择图片" action={<span className="chip">{images.length}/24</span>}>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <label
            className="chip"
            style={{ cursor: 'pointer', padding: '7px 14px', background: 'var(--accent)', color: '#fff', border: 'none' }}
          >
            添加图片
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(event) => {
                void onFiles(event.target.files)
                event.target.value = ''
              }}
              style={{ display: 'none' }}
            />
          </label>
          <Button variant="ghost" onClick={download} disabled={images.length === 0}>下载 PNG</Button>
          <Button variant="danger" onClick={clear} disabled={images.length === 0}>清空</Button>
        </div>
        {error && <div style={{ color: 'var(--danger)', fontSize: 13, marginTop: 8 }}>{error}</div>}
        {images.length > 0 && (
          <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            {images.map((item, index) => (
              <span key={item.url} className="chip" title={item.name}>
                {index + 1}. {item.name.length > 14 ? `${item.name.slice(0, 12)}…` : item.name}
              </span>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="布局">
        <div className="grid2">
          <Field label="列数">
            <Select
              value={columns}
              onChange={setColumns}
              options={[
                { value: '2', label: '2 列' },
                { value: '3', label: '3 列（九宫格）' },
                { value: '4', label: '4 列' },
                { value: '5', label: '5 列' },
                { value: '6', label: '6 列' },
              ]}
            />
          </Field>
          <Field label="单格比例">
            <Select
              value={ratio}
              onChange={setRatio}
              options={[
                { value: '1', label: '方形 1:1' },
                { value: '1.3333', label: '横图 4:3' },
                { value: '1.7778', label: '横图 16:9' },
                { value: '0.75', label: '竖图 3:4' },
                { value: '0.5625', label: '竖图 9:16' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="输出宽度 (px)">
            <Input value={width} onChange={setWidth} type="number" min={200} max={4000} />
          </Field>
          <Field label="背景色">
            <Input value={background} onChange={setBackground} placeholder="#0f172a" />
          </Field>
        </div>
        <div className="grid2">
          <Field label={`间距 ${gap}px`}>
            <Range value={gap} onChange={setGap} min={0} max={48} step={2} ariaLabel="间距" />
          </Field>
          <Field label={`圆角 ${radius}px`}>
            <Range value={radius} onChange={setRadius} min={0} max={40} step={2} ariaLabel="圆角" />
          </Field>
        </div>
      </Panel>

      <Panel title="预览">
        <canvas
          ref={canvasRef}
          style={{
            width: '100%',
            height: 'auto',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border)',
            display: 'block',
          }}
        />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>图片按「等比缩放 + 居中裁切」填满格子，所以不同比例的原图不会变形，边缘会被裁掉一点。</li>
          <li>所有处理都在本地 Canvas 完成，图片不会上传；刷新页面即释放。</li>
          <li>最多一次 24 张，输出宽度上限 4000px，受浏览器 canvas 尺寸限制。</li>
          <li>想保留完整画面不裁切，把背景色设成图片主色、间距调大，视觉上接近「留白」效果。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
