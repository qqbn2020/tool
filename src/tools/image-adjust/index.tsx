import { useEffect, useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range, Select } from '../../shared/components/Controls'

function humanSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

const PRESETS: Array<[string, number, number, number, number]> = [
  ['原图', 0, 0, 0, 0],
  ['提亮通透', 12, 8, 6, 4],
  ['高对比黑白', 0, 25, -100, 0],
  ['暖调胶片', 6, -6, -4, 18],
  ['冷调清透', 4, 6, 4, -16],
  ['柔和低饱和', 8, -12, -22, 2],
]

export default function ImageAdjustTool() {
  const [source, setSource] = useState<{ name: string; size: number; element: HTMLImageElement } | null>(null)
  const [brightness, setBrightness] = useState(0)
  const [contrast, setContrast] = useState(0)
  const [saturation, setSaturation] = useState(0)
  const [warmth, setWarmth] = useState(0)
  const [quality, setQuality] = useState(90)
  const [format, setFormat] = useState('image/jpeg')
  const [result, setResult] = useState<{ url: string; size: number } | null>(null)
  const [error, setError] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const urlRef = useRef<string | null>(null)

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    }
  }, [])

  const load = async (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('请选择图片文件')
      return
    }
    const url = URL.createObjectURL(file)
    const element = new Image()
    element.src = url
    try {
      await element.decode()
      setSource({ name: file.name, size: file.size, element })
      setResult(null)
      setError('')
    } catch {
      setError('这张图片无法读取，可能是 HEIC 或文件损坏')
    }
  }

  const filterCss = useMemo(
    () => `brightness(${1 + brightness / 100}) contrast(${1 + contrast / 100}) saturate(${1 + saturation / 100})`,
    [brightness, contrast, saturation]
  )

  const render = async (download: boolean) => {
    if (!source) return
    const { naturalWidth, naturalHeight } = source.element
    const canvas = canvasRef.current ?? document.createElement('canvas')
    canvasRef.current = canvas
    canvas.width = naturalWidth
    canvas.height = naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      setError('当前浏览器不支持 Canvas')
      return
    }
    ctx.filter = filterCss
    if (format === 'image/jpeg') {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    ctx.drawImage(source.element, 0, 0)
    ctx.filter = 'none'

    if (warmth !== 0) {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const pixels = data.data
      const shift = warmth * 1.1
      for (let i = 0; i < pixels.length; i += 4) {
        pixels[i] = Math.max(0, Math.min(255, pixels[i] + shift))
        pixels[i + 1] = Math.max(0, Math.min(255, pixels[i + 1] + shift * 0.15))
        pixels[i + 2] = Math.max(0, Math.min(255, pixels[i + 2] - shift))
      }
      ctx.putImageData(data, 0, 0)
    }

    const blob = await new Promise<Blob | null>(resolve => {
      canvas.toBlob(resolve, format, format === 'image/png' ? undefined : quality / 100)
    })
    if (!blob) {
      setError('导出失败，请换一种格式试试')
      return
    }
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    const url = URL.createObjectURL(blob)
    urlRef.current = url
    setResult({ url, size: blob.size })
    if (download) {
      const link = document.createElement('a')
      link.href = url
      link.download = `adjusted-${Date.now()}.${format === 'image/png' ? 'png' : 'jpg'}`
      link.click()
    }
  }

  const baseName = source ? source.name.replace(/\.[^.]+$/, '') : 'image'

  return (
    <ToolLayout
      title="图片明暗调整"
      description="拖滑块调亮度、对比度、饱和度与色温，实时看效果，满意了直接导出"
    >
      <Panel title="选择图片">
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <label
            className="chip"
            style={{ cursor: 'pointer', padding: '7px 14px', background: 'var(--accent)', color: '#fff', border: 'none' }}
          >
            选择图片
            <input
              type="file"
              accept="image/*"
              onChange={event => {
                void load(event.target.files?.[0])
                event.target.value = ''
              }}
              style={{ display: 'none' }}
            />
          </label>
          {source && (
            <span className="chip">
              {source.name} · {source.element.naturalWidth}×{source.element.naturalHeight} · {humanSize(source.size)}
            </span>
          )}
        </div>
        {error && <div style={{ color: 'var(--danger)', fontSize: 13, marginTop: 8 }}>{error}</div>}
      </Panel>

      <Panel title="参数">
        <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
          {PRESETS.map(([name, b, c, s, w]) => (
            <button
              key={name}
              type="button"
              className="chip"
              style={{ cursor: 'pointer', border: '1px solid var(--border)' }}
              onClick={() => {
                setBrightness(b)
                setContrast(c)
                setSaturation(s)
                setWarmth(w)
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="grid2">
          <Field label={`亮度 ${brightness}`}>
            <Range value={brightness} onChange={setBrightness} min={-60} max={60} step={1} ariaLabel="亮度" />
          </Field>
          <Field label={`对比度 ${contrast}`}>
            <Range value={contrast} onChange={setContrast} min={-50} max={60} step={1} ariaLabel="对比度" />
          </Field>
          <Field label={`饱和度 ${saturation}`}>
            <Range value={saturation} onChange={setSaturation} min={-100} max={60} step={1} ariaLabel="饱和度" />
          </Field>
          <Field label={`色温 ${warmth}`} hint="正值偏暖，负值偏冷">
            <Range value={warmth} onChange={setWarmth} min={-40} max={40} step={1} ariaLabel="色温" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="导出格式">
            <Select
              value={format}
              onChange={setFormat}
              options={[
                { value: 'image/jpeg', label: 'JPEG（体积小）' },
                { value: 'image/png', label: 'PNG（无损，可透明）' },
              ]}
            />
          </Field>
          <Field label={`JPEG 质量 ${quality}%`}>
            <Range value={quality} onChange={setQuality} min={50} max={100} step={1} ariaLabel="质量" />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 4 }}>
          <Button onClick={() => void render(false)} disabled={!source}>
            生成预览
          </Button>
          <Button variant="ghost" onClick={() => void render(true)} disabled={!source}>
            直接下载
          </Button>
        </div>
      </Panel>

      <Panel title="预览" action={result ? <span className="chip">{humanSize(result.size)}</span> : undefined}>
        {source ? (
          <div className="grid2">
            <div>
              <div className="faint" style={{ fontSize: 12, marginBottom: 6 }}>原图</div>
              <img src={source.element.src} alt="原图" style={{ width: '100%', borderRadius: 'var(--radius-md)' }} />
            </div>
            <div>
              <div className="faint" style={{ fontSize: 12, marginBottom: 6 }}>效果预览（未导出）</div>
              <img
                src={source.element.src}
                alt="预览"
                style={{ width: '100%', borderRadius: 'var(--radius-md)', filter: filterCss }}
              />
            </div>
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>先选择一张图片</div>
        )}
        {result && (
          <div style={{ marginTop: 10 }}>
            <a
              className="chip"
              href={result.url}
              download={`${baseName}-adjusted.${format === 'image/png' ? 'png' : 'jpg'}`}
              style={{ padding: '7px 14px', background: 'var(--success)', color: '#fff', textDecoration: 'none' }}
            >
              下载结果 · {humanSize(result.size)}
            </a>
          </div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>亮度、对比度、饱和度用 Canvas 的 filter 一次性完成，性能好且与 CSS filter 表现一致。</li>
          <li>色温需要对像素逐个加减通道值，所以导出会比纯 filter 慢，大图需要等一两秒。</li>
          <li>JPEG 不支持透明，导出前会铺白底；需要保留透明请选 PNG。</li>
          <li>预览用的是 CSS filter（速度快），导出走 Canvas（像素级一致），两者效果基本相同。</li>
          <li>所有处理都在本机完成，图片不会上传到任何服务器。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
