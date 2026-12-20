import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range, ResultBox, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

const dither = (value: number, levels: number) => {
  const step = 255 / (levels - 1)
  return Math.round(value / step) * step
}

export default function ImagePosterizeTool() {
  const [src, setSrc] = useState('')
  const [name, setName] = useState('')
  const [levels, setLevels] = useState(5)
  const [mode, setMode] = useState<'poster' | 'pop'>('poster')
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
      const maxSide = 1000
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
      const count = Math.max(2, Math.min(16, levels))
      for (let i = 0; i < pixels.length; i += 4) {
        if (mode === 'poster') {
          pixels[i] = dither(pixels[i], count)
          pixels[i + 1] = dither(pixels[i + 1], count)
          pixels[i + 2] = dither(pixels[i + 2], count)
        } else {
          // 波普：先按亮度分级，再套用高饱和三色，只保留几档平涂
          const luminance = 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]
          const band = Math.round((luminance / 255) * (count - 1)) / (count - 1)
          pixels[i] = Math.round(40 + band * 215)
          pixels[i + 1] = Math.round(10 + band * 120)
          pixels[i + 2] = Math.round(90 + band * 130)
        }
      }
      context.putImageData(data, 0, 0)
      setInfo(`${width} × ${height} 像素，${count} 级${mode === 'pop' ? '（波普）' : ''}`)
    }
    image.src = src
    return () => {
      alive = false
    }
  }, [src, levels, mode])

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
      link.download = `${name || 'image'}-posterize.png`
      link.click()
      URL.revokeObjectURL(url)
      toast('已开始下载', 'success')
    }, 'image/png')
  }

  return (
    <ToolLayout
      title="图片色彩分级"
      description="把 RGB 每个通道量化成有限档，颜色被压成几块平涂，得到海报、波普或版画感。级数越少越抽象，3–5 级最适合做封面。"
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

      <Panel title="分级">
        <Field label={`每个通道 ${levels} 级`}>
          <Range value={levels} onChange={setLevels} min={2} max={12} step={1} ariaLabel="分级数" />
        </Field>
        <Field label="风格">
          <Segmented
            value={mode}
            onChange={value => setMode(value as 'poster' | 'pop')}
            options={[
              { value: 'poster', label: '原色分级' },
              { value: 'pop', label: '波普平涂' },
            ]}
          />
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

      <Panel title="原理">
        <ResultBox
          value={'原色分级：\nstep = 255 / (N − 1)\n每通道 v′ = round(v / step) × step\n\n波普平涂：\n先取亮度 → 量化到 N 档 → 映射到固定色谱（洋红→黄）\n\n级数为 2 时只剩黑与白，接近纯二值化；级数 ≥ 8 时已经接近原图。'}
          rows={9}
        />
        <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, lineHeight: 1.9 }}>
          <li>分级后色彩断层可能变成可见的色带，加 1–2 级或对原图先轻微模糊可缓解。</li>
          <li>波普模式会丢弃原始色相，只保留明暗关系，适合剪影强烈的照片。</li>
          <li>预览最长边 1000 px，导出分辨率与预览一致。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
