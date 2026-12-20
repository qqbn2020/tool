import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './favicon.module.css'

const SIZES = [16, 32, 48, 64, 128, 180, 192, 256, 512]
const ICO_SIZES = [16, 32, 48, 64, 128, 256]

interface Source {
  name: string
  url: string
  width: number
  height: number
  image: HTMLImageElement
}

interface Render {
  size: number
  url: string
  blob: Blob
}

const formatSize = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(2)} MB`

function renderPng(image: HTMLImageElement, size: number, background: string): Promise<Blob | null> {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) return Promise.resolve(null)
  if (background !== 'transparent') {
    context.fillStyle = background
    context.fillRect(0, 0, size, size)
  }
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  const scale = Math.min(size / image.naturalWidth, size / image.naturalHeight)
  const drawWidth = image.naturalWidth * scale
  const drawHeight = image.naturalHeight * scale
  context.drawImage(image, (size - drawWidth) / 2, (size - drawHeight) / 2, drawWidth, drawHeight)
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'))
}

/** 把多张 PNG 打包成 ICO（Vista+ 支持 PNG 内嵌格式） */
async function buildIco(entries: Render[]): Promise<Blob> {
  const buffers = await Promise.all(entries.map((entry) => entry.blob.arrayBuffer()))
  const headerSize = 6 + entries.length * 16
  const total = headerSize + buffers.reduce((sum, buffer) => sum + buffer.byteLength, 0)
  const out = new ArrayBuffer(total)
  const view = new DataView(out)
  view.setUint16(0, 0, true)
  view.setUint16(2, 1, true)
  view.setUint16(4, entries.length, true)

  let offset = headerSize
  entries.forEach((entry, index) => {
    const buffer = new Uint8Array(buffers[index])
    const pointer = 6 + index * 16
    const dimension = entry.size >= 256 ? 0 : entry.size
    view.setUint8(pointer, dimension)
    view.setUint8(pointer + 1, dimension)
    view.setUint8(pointer + 2, 0)
    view.setUint8(pointer + 3, 0)
    view.setUint16(pointer + 4, 1, true)
    view.setUint16(pointer + 6, 32, true)
    view.setUint32(pointer + 8, buffer.byteLength, true)
    view.setUint32(pointer + 12, offset, true)
    new Uint8Array(out, offset, buffer.byteLength).set(buffer)
    offset += buffer.byteLength
  })

  return new Blob([out], { type: 'image/x-icon' })
}

export default function FaviconTool() {
  const [source, setSource] = useState<Source | null>(null)
  const [renders, setRenders] = useState<Render[]>([])
  const [background, setBackground] = useState('transparent')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const urlsRef = useRef<string[]>([])
  const toast = useToast()

  useEffect(() => {
    return () => {
      if (source) URL.revokeObjectURL(source.url)
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleFile = (file: File) => {
    setError('')
    if (!file.type.startsWith('image/')) {
      setError('请选择图片文件（PNG / JPG / WebP / SVG 截图）')
      return
    }
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      setSource((prev) => {
        if (prev) URL.revokeObjectURL(prev.url)
        return { name: file.name, url, width: image.naturalWidth, height: image.naturalHeight, image }
      })
      setRenders([])
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      setError('图片解析失败，建议使用方形 PNG')
    }
    image.src = url
  }

  const generate = async () => {
    if (!source) return
    setBusy(true)
    urlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    urlsRef.current = []
    const next: Render[] = []
    for (const size of SIZES) {
      const blob = await renderPng(source.image, size, background)
      if (!blob) continue
      const url = URL.createObjectURL(blob)
      urlsRef.current.push(url)
      next.push({ size, url, blob })
    }
    setRenders(next)
    setBusy(false)
  }

  const download = (render: Render) => {
    const link = document.createElement('a')
    link.href = render.url
    link.download = `icon-${render.size}.png`
    link.click()
  }

  const downloadIco = async () => {
    const targets = renders.filter((render) => ICO_SIZES.includes(render.size))
    if (targets.length === 0) return
    const blob = await buildIco(targets)
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'favicon.ico'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 4000)
  }

  const snippet = `<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/icon-32.png">
<link rel="apple-touch-icon" sizes="180x180" href="/icon-180.png">
<link rel="manifest" href="/site.webmanifest">`

  return (
    <ToolLayout
      title="网站图标生成器"
      description="上传一张方形图，一次得到 16–512 全套 PNG 与多尺寸 favicon.ico（PNG 内嵌标准），并附引用代码"
    >
      <Panel title="选择图片">
        <div
          className={styles.dropzone}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click()
          }}
        >
          <span className={styles.dropIcon}>＋</span>
          <span className={styles.dropText}>点击选择图片</span>
          <span className={styles.dropHint}>建议方形、主体居中；非方形会自动居中留白</span>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) handleFile(file)
            event.target.value = ''
          }}
        />
        {error && <div className={styles.error}>{error}</div>}
      </Panel>

      {source && (
        <Panel title="导出设置">
          <div className={styles.form}>
            <Field label="背景">
              <Select
                value={background}
                onChange={setBackground}
                ariaLabel="背景"
                options={[
                  { value: 'transparent', label: '透明' },
                  { value: '#ffffff', label: '白色' },
                  { value: '#000000', label: '黑色' },
                  { value: '#4f46e5', label: '主题靛蓝' },
                ]}
              />
            </Field>
            <Field label="原图" hint={`${source.width} × ${source.height}`}>
              <div className={styles.origin}>
                <img src={source.url} alt="原图" />
              </div>
            </Field>
            <Button onClick={generate} disabled={busy}>
              {busy ? '生成中…' : '生成全套尺寸'}
            </Button>
          </div>
        </Panel>
      )}

      {renders.length > 0 && (
        <Panel
          title="生成结果"
          action={<Button onClick={downloadIco}>下载 favicon.ico</Button>}
        >
          <div className={styles.grid}>
            {renders.map((render) => (
              <button key={render.size} type="button" className={styles.cell} onClick={() => download(render)}>
                <span className={styles.thumb}>
                  <img src={render.url} alt={`${render.size} 像素图标`} />
                </span>
                <span className={styles.cellLabel}>{render.size}px</span>
                <span className={styles.cellSize}>{formatSize(render.blob.size)}</span>
              </button>
            ))}
          </div>
          <p className={styles.note}>
            favicon.ico 内含 {ICO_SIZES.join(' / ')} 六种尺寸；点击任意方块可单独下载该尺寸 PNG。
          </p>
        </Panel>
      )}

      <Panel
        title="HTML 引用片段"
        action={
          <Button
            variant="ghost"
            onClick={async () => {
              if (await copyText(snippet)) toast('已复制引用代码', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={snippet} rows={5} />
        <p className={styles.note}>
          把下载好的 icon-*.png 与 favicon.ico 放到站点根目录即可；如需 PWA 图标，再补一个 site.webmanifest（
          参考 192 / 512 两个尺寸）。
        </p>
      </Panel>
    </ToolLayout>
  )
}
