import { useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Range, Segmented } from '../../shared/components/Controls'

const SIZES: { key: string; label: string; w: number; h: number }[] = [
  { key: 'one', label: '一寸 25×35mm', w: 295, h: 413 },
  { key: 'two', label: '二寸 35×49mm', w: 413, h: 579 },
  { key: 'small2', label: '小二寸 35×45mm', w: 413, h: 531 },
  { key: 'passport', label: '护照 33×48mm', w: 390, h: 567 },
  { key: 'visa', label: '美签 51×51mm', w: 600, h: 600 },
  { key: 'license', label: '驾照 22×32mm', w: 260, h: 378 },
]

const BACKGROUNDS: Record<string, string> = {
  white: '#ffffff',
  blue: '#438edb',
  red: '#d93a3a',
  gray: '#d8dde3',
}

export default function IdPhotoTool() {
  const [sizeKey, setSizeKey] = useState('one')
  const [bg, setBg] = useState<'white' | 'blue' | 'red' | 'gray'>('white')
  const [zoom, setZoom] = useState(100)
  const [offsetY, setOffsetY] = useState(0)
  const [loaded, setLoaded] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const sheetRef = useRef<HTMLCanvasElement | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)

  const current = SIZES.filter((item) => item.key === sizeKey)[0]

  const render = (nextSize = sizeKey, nextBg = bg, nextZoom = zoom, nextOffset = offsetY) => {
    const canvas = canvasRef.current
    const image = imageRef.current
    const size = SIZES.filter((item) => item.key === nextSize)[0]
    if (!canvas || !size) return
    canvas.width = size.w
    canvas.height = size.h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = BACKGROUNDS[nextBg]
    ctx.fillRect(0, 0, size.w, size.h)
    if (image) {
      const scale = Math.max(size.w / image.naturalWidth, size.h / image.naturalHeight) * (nextZoom / 100)
      const drawW = image.naturalWidth * scale
      const drawH = image.naturalHeight * scale
      const dx = (size.w - drawW) / 2
      const dy = (size.h - drawH) / 2 + (nextOffset / 100) * size.h
      ctx.drawImage(image, dx, dy, drawW, drawH)
    }
    const border = Math.max(1, Math.round(size.w / 60))
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = border
    ctx.strokeRect(border / 2, border / 2, size.w - border, size.h - border)
  }

  const onFile = (file: File | null) => {
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      imageRef.current = img
      setLoaded(true)
      render()
    }
    img.src = url
  }

  const savePhoto = () => {
    const canvas = canvasRef.current
    if (!canvas || !loaded) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = '证件照-' + current.label.split(' ')[0] + '.png'
    link.click()
  }

  const saveSheet = () => {
    const sheet = sheetRef.current
    const photo = canvasRef.current
    if (!sheet || !photo || !loaded) return
    const g = sheet.getContext('2d')
    if (!g) return
    sheet.width = 1800
    sheet.height = 1200
    g.fillStyle = '#ffffff'
    g.fillRect(0, 0, sheet.width, sheet.height)
    const gap = 30
    const cols = Math.max(1, Math.floor((sheet.width - gap) / (photo.width + gap)))
    const rows = Math.max(1, Math.floor((sheet.height - gap) / (photo.height + gap)))
    const totalW = cols * photo.width + (cols - 1) * gap
    const totalH = rows * photo.height + (rows - 1) * gap
    const startX = (sheet.width - totalW) / 2
    const startY = (sheet.height - totalH) / 2
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        g.drawImage(photo, startX + c * (photo.width + gap), startY + r * (photo.height + gap))
      }
    }
    const link = document.createElement('a')
    link.href = sheet.toDataURL('image/png')
    link.download = '证件照排版-6寸.png'
    link.click()
  }

  return (
    <ToolLayout description="裁切证件照并按相纸拼版：选尺寸与底色、微调位置，导出单张或 6 寸整版去冲印">
      <Panel title="规格">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          {SIZES.map((item) => (
            <button
              key={item.key}
              type="button"
              className="chip"
              style={{ cursor: 'pointer', borderColor: sizeKey === item.key ? 'var(--accent)' : undefined, color: sizeKey === item.key ? 'var(--accent)' : undefined }}
              onClick={() => { setSizeKey(item.key); render(item.key) }}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="row" style={{ gap: 18, marginTop: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Segmented
            value={bg}
            onChange={(value) => { setBg(value); render(sizeKey, value) }}
            options={[{ value: 'white', label: '白底' }, { value: 'blue', label: '蓝底' }, { value: 'red', label: '红底' }, { value: 'gray', label: '灰底' }]}
          />
          <div className="stack" style={{ gap: 6, minWidth: 170 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>放大 {zoom}%</span>
            <Range value={zoom} onChange={(value) => { setZoom(value); render(sizeKey, bg, value) }} min={100} max={240} ariaLabel="放大" />
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 170 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>上下微调 {offsetY}</span>
            <Range value={offsetY} onChange={(value) => { setOffsetY(value); render(sizeKey, bg, zoom, value) }} min={-30} max={30} ariaLabel="上下微调" />
          </div>
        </div>
      </Panel>

      <Panel title="上传与导出">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <input type="file" accept="image/*" onChange={(event) => onFile(event.target.files ? event.target.files[0] : null)} aria-label="选择照片" />
          <Button onClick={savePhoto} disabled={!loaded}>导出单张</Button>
          <Button variant="ghost" onClick={saveSheet} disabled={!loaded}>导出 6 寸排版</Button>
          <span className="chip">{current.w} × {current.h} px · 300dpi</span>
        </div>
        <p className="faint" style={{ marginTop: 12, marginBottom: 0, lineHeight: 1.8 }}>
          已经抠好透明底的人像效果最好：先在本站「AI 抠图」把背景去掉，再来这里换底色。
          直接上传普通照片也能裁切排版，只是背景不会替换，只做居中裁切与拼版。
        </p>
      </Panel>

      <Panel title="预览">
        <div className="row" style={{ gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <canvas ref={canvasRef} width={295} height={413} style={{ width: 220, height: 'auto', borderRadius: 8, border: '1px solid var(--border)', background: '#fff' }} />
          <div className="stack" style={{ gap: 6 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>6 寸相纸拼版预览</span>
            <canvas ref={sheetRef} width={1800} height={1200} style={{ width: 300, height: 'auto', borderRadius: 8, border: '1px solid var(--border)', background: '#fff' }} />
            <span className="faint" style={{ fontSize: 12 }}>点「导出 6 寸排版」生成实际尺寸的拼版图</span>
          </div>
        </div>
      </Panel>
    </ToolLayout>
  )
}
