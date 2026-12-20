import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range, ResultBox, Segmented, Input } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

const hexToRgb = (hex: string): [number, number, number] => {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map(char => char + char).join('') : clean
  const value = Number.parseInt(full, 16)
  if (Number.isNaN(value)) return [0, 0, 0]
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

export default function ImageDuotoneTool() {
  const [src, setSrc] = useState('')
  const [name, setName] = useState('')
  const [dark, setDark] = useState('#0f172a')
  const [light, setLight] = useState('#f59e0b')
  const [contrast, setContrast] = useState(110)
  const [channel, setChannel] = useState<'luma' | 'red' | 'green' | 'blue'>('luma')
  const [info, setInfo] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const toast = useToast()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !src) return
    let alive = true
    const image = new Image()
    image.onload = () => {
      if (!alive) return
      const maxSide = 1200
      const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight))
      const width = Math.max(1, Math.round(image.naturalWidth * scale))
      const height = Math.max(1, Math.round(image.naturalHeight * scale))
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')
      if (!context) return
      context.drawImage(image, 0, 0, width, height)
      const data = context.getImageData(0, 0, width, height)
      const pixels = data.data
      const [dr, dg, db] = hexToRgb(dark)
      const [lr, lg, lb] = hexToRgb(light)
      const k = contrast / 100
      for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i]
        const g = pixels[i + 1]
        const b = pixels[i + 2]
        const base =
          channel === 'luma'
            ? 0.2126 * r + 0.7152 * g + 0.0722 * b
            : channel === 'red'
              ? r
              : channel === 'green'
                ? g
                : b
        // 以 128 为中心做对比度拉伸，再归一化到 0–1
        const stretched = Math.max(0, Math.min(255, (base - 128) * k + 128))
        const t = stretched / 255
        pixels[i] = Math.round(dr + (lr - dr) * t)
        pixels[i + 1] = Math.round(dg + (lg - dg) * t)
        pixels[i + 2] = Math.round(db + (lb - db) * t)
      }
      context.putImageData(data, 0, 0)
      setInfo(`${width} × ${height} 像素，${channel === 'luma' ? '按亮度' : `按 ${channel} 通道`}映射`)
    }
    image.src = src
    return () => {
      alive = false
    }
  }, [src, dark, light, contrast, channel])

  const onFile = (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast('请选择图片文件', 'error')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setSrc(String(reader.result))
      setName(file.name.replace(/\.[^.]+$/, '') || 'image')
    }
    reader.readAsDataURL(file)
  }

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas || !src) return
    canvas.toBlob(blob => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${name || 'image'}-duotone.png`
      link.click()
      URL.revokeObjectURL(url)
      toast('已开始下载', 'success')
    }, 'image/png')
  }

  return (
    <ToolLayout
      title="图片双色调"
      description="把图片的明暗映射到两种颜色之间，得到海报感的双色调效果。改两个颜色就能换整套风格，适合做封面、Banner 与专辑图。"
    >
      <Panel title="选择图片">
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border)',
            background: 'var(--surface-2)',
            cursor: 'pointer',
          }}
        >
          <input type="file" accept="image/*" onChange={event => onFile(event.target.files?.[0])} style={{ display: 'none' }} />
          选择图片
        </label>
        {info && <div className="faint" style={{ marginTop: 10 }}>{info}</div>}
        {!src && <div className="faint" style={{ marginTop: 10 }}>尚未选择图片</div>}
      </Panel>

      <Panel title="配色">
        <div className="grid2">
          <Field label="暗部颜色">
            <Input value={dark} onChange={setDark} placeholder="#0f172a" />
          </Field>
          <Field label="亮部颜色">
            <Input value={light} onChange={setLight} placeholder="#f59e0b" />
          </Field>
          <Field label="映射通道">
            <Segmented
              value={channel}
              onChange={value => setChannel(value as 'luma' | 'red' | 'green' | 'blue')}
              options={[
                { value: 'luma', label: '亮度' },
                { value: 'red', label: '红' },
                { value: 'green', label: '绿' },
                { value: 'blue', label: '蓝' },
              ]}
            />
          </Field>
          <Field label="预设">
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <Button variant="ghost" onClick={() => { setDark('#0b1026'); setLight('#f2b880') }}>夜橙</Button>
              <Button variant="ghost" onClick={() => { setDark('#052e2b'); setLight('#a7f3d0') }}>薄荷</Button>
              <Button variant="ghost" onClick={() => { setDark('#3b0764'); setLight('#f0abfc') }}>霓虹</Button>
            </div>
          </Field>
        </div>
        <Field label={`对比度 ${contrast}%`}>
          <Range value={contrast} onChange={setContrast} min={50} max={200} step={5} ariaLabel="对比度" />
        </Field>
      </Panel>

      <Panel title="预览">
        <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', padding: 12, textAlign: 'center' }}>
          <canvas ref={canvasRef} style={{ maxWidth: '100%', height: 'auto', borderRadius: 'var(--radius-sm)' }} />
          {!src && <div className="faint">选择图片后在这里预览</div>}
        </div>
        <div style={{ marginTop: 12 }}>
          <Button onClick={download} disabled={!src}>导出 PNG</Button>
        </div>
      </Panel>

      <Panel title="做法">
        <ResultBox
          value={'1. 取每个像素的亮度（0.2126R + 0.7152G + 0.0722B）或以某个通道为准\n2. 以 128 为中心按对比度拉伸：v′ = (v − 128) × k + 128\n3. 归一化到 0–1 后线性插值：c = 暗部色 + (亮部色 − 暗部色) × t\n4. 用通道而非亮度映射，可得到类似通道混合的撞色效果'}
          rows={6}
        />
        <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, lineHeight: 1.9 }}>
          <li>双色调的关键是两端色差足够大，同色系会退化成单色渐变。</li>
          <li>先把原图转成灰度再映射，结果更干净；直接映射会保留一点原色偏。</li>
          <li>导出分辨率与预览一致（最长边 1200 px）。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
