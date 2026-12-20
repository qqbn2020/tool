import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, Select } from '../../shared/components/Controls'

type Format = 'image/png' | 'image/jpeg' | 'image/webp'

const FORMATS: { value: Format; label: string; ext: string }[] = [
  { value: 'image/webp', label: 'WebP（体积最小，现代浏览器都支持）', ext: 'webp' },
  { value: 'image/jpeg', label: 'JPEG（照片首选，不支持透明）', ext: 'jpg' },
  { value: 'image/png', label: 'PNG（无损，支持透明）', ext: 'png' },
]

function humanSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

export default function ImageConvertTool() {
  const [source, setSource] = useState<{ name: string; size: number; element: HTMLImageElement } | null>(null)
  const [format, setFormat] = useState<Format>('image/webp')
  const [quality, setQuality] = useState(82)
  const [maxEdge, setMaxEdge] = useState('0')
  const [result, setResult] = useState<{ url: string; size: number; width: number; height: number } | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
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
      setError('这张图片无法读取（可能是 HEIC 或损坏文件）')
    }
  }

  const convert = async () => {
    if (!source) return
    setBusy(true)
    setError('')
    try {
      const limit = Math.max(0, Number(maxEdge) || 0)
      const { naturalWidth, naturalHeight } = source.element
      const scale = limit > 0 ? Math.min(1, limit / Math.max(naturalWidth, naturalHeight)) : 1
      const width = Math.max(1, Math.round(naturalWidth * scale))
      const height = Math.max(1, Math.round(naturalHeight * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('canvas unavailable')
      // JPEG 不支持透明，先铺白底，否则透明区域会变黑
      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, width, height)
      }
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(source.element, 0, 0, width, height)
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, format, format === 'image/png' ? undefined : quality / 100)
      })
      if (!blob) {
        setError('浏览器不支持该格式导出（Safari 旧版本可能不支持 WebP 编码）')
        setBusy(false)
        return
      }
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      const url = URL.createObjectURL(blob)
      urlRef.current = url
      setResult({ url, size: blob.size, width, height })
    } catch {
      setError('转换失败，换一张图片或换个格式再试')
    }
    setBusy(false)
  }

  const ext = FORMATS.find((item) => item.value === format)?.ext ?? 'img'
  const baseName = source ? source.name.replace(/\.[^.]+$/, '') : 'image'

  return (
    <ToolLayout
      title="图片格式转换"
      description="用浏览器自带的 Canvas 编码器转 WebP / JPEG / PNG，顺带压缩质量与长边，不上传任何文件"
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
              onChange={(event) => {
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

      <Panel title="输出设置">
        <Field label="目标格式">
          <Select
            value={format}
            onChange={(value) => setFormat(value as Format)}
            grow
            options={FORMATS.map((item) => ({ value: item.value, label: item.label }))}
          />
        </Field>
        <div className="grid2">
          <Field label={`质量 ${quality}%`} hint="PNG 为无损格式，质量参数不生效">
            <Range value={quality} onChange={setQuality} min={30} max={100} step={1} ariaLabel="质量" />
          </Field>
          <Field label="最大长边 (px)" hint="0 表示保持原尺寸；大于 0 时等比缩小">
            <Input value={maxEdge} onChange={setMaxEdge} type="number" min={0} />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 4 }}>
          <Button onClick={() => void convert()} disabled={!source || busy}>
            {busy ? '转换中…' : '开始转换'}
          </Button>
          {result && (
            <a
              className="chip"
              href={result.url}
              download={`${baseName}.${ext}`}
              style={{ padding: '7px 14px', background: 'var(--success)', color: '#fff', textDecoration: 'none' }}
            >
              下载 {baseName}.{ext}
            </a>
          )}
        </div>
      </Panel>

      {result && (
        <Panel
          title="结果"
          action={
            <span className="chip">
              {humanSize(result.size)}
              {source ? ` · ${((result.size / source.size) * 100).toFixed(0)}% 原体积` : ''}
            </span>
          }
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {source && (
              <figure style={{ margin: 0 }}>
                <img
                  src={source.element.src}
                  alt="原图"
                  style={{ width: '100%', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}
                />
                <figcaption className="faint" style={{ fontSize: 12, marginTop: 6 }}>
                  原图 {source.element.naturalWidth}×{source.element.naturalHeight} · {humanSize(source.size)}
                </figcaption>
              </figure>
            )}
            <figure style={{ margin: 0 }}>
              <img
                src={result.url}
                alt="转换结果"
                style={{ width: '100%', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}
              />
              <figcaption className="faint" style={{ fontSize: 12, marginTop: 6 }}>
                输出 {result.width}×{result.height} · {humanSize(result.size)}
              </figcaption>
            </figure>
          </div>
        </Panel>
      )}

      <Panel title="格式怎么选">
        <table className="data-table">
          <thead>
            <tr>
              <th>格式</th>
              <th>透明</th>
              <th>适合</th>
              <th>体积</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>WebP</td><td>支持</td><td>网页配图、商品图，几乎万能</td><td>最小（同等画质约省 30%）</td></tr>
            <tr><td>JPEG</td><td>不支持</td><td>照片、复杂渐变</td><td>小</td></tr>
            <tr><td>PNG</td><td>支持</td><td>截图、图标、需要无损的图</td><td>大</td></tr>
          </tbody>
        </table>
        <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>JPEG 会先铺白底：原图透明区域变成白色，而不是黑色。</li>
          <li>Safari 16 之前的版本不支持 WebP 编码，转换会提示失败，换 Chrome / Edge 即可。</li>
          <li>质量 80–85 是画质与体积的平衡点，再往上体积增长很快、肉眼几乎看不出差别。</li>
          <li>截图转 JPEG 会出现文字边缘发虚，这类图请继续用 PNG 或 WebP 无损模式。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
