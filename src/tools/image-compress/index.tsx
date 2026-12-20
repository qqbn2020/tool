import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Range, Select } from '../../shared/components/Controls'
import styles from './image-compress.module.css'

interface Source {
  name: string
  size: number
  url: string
  width: number
  height: number
  image: HTMLImageElement
}

interface Result {
  url: string
  size: number
  width: number
  height: number
}

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

const FORMATS = [
  { value: 'image/jpeg', label: 'JPG' },
  { value: 'image/webp', label: 'WebP' },
  { value: 'image/png', label: 'PNG' },
]

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/png': 'png',
}

export default function ImageCompressTool() {
  const [source, setSource] = useState<Source | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [maxWidth, setMaxWidth] = useState('1600')
  const [quality, setQuality] = useState(0.75)
  const [format, setFormat] = useState('image/jpeg')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const resultRef = useRef<Result | null>(null)

  useEffect(() => {
    resultRef.current = result
  }, [result])

  useEffect(() => {
    return () => {
      if (source) URL.revokeObjectURL(source.url)
      if (resultRef.current) URL.revokeObjectURL(resultRef.current.url)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleFile = (file: File) => {
    setError('')
    if (!file.type.startsWith('image/')) {
      setError('请选择图片文件（JPG / PNG / WebP）')
      return
    }
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      setSource((prev) => {
        if (prev) URL.revokeObjectURL(prev.url)
        return { name: file.name, size: file.size, url, width: image.naturalWidth, height: image.naturalHeight, image }
      })
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      setError('图片解析失败，请换一张试试')
    }
    image.src = url
  }

  useEffect(() => {
    if (!source) return
    let cancelled = false
    setBusy(true)
    const image = source.image
    const limit = Number(maxWidth) > 0 ? Number(maxWidth) : image.naturalWidth
    const scale = Math.min(1, limit / image.naturalWidth)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) {
      setBusy(false)
      return
    }
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    if (format === 'image/jpeg') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }
    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    canvas.toBlob(
      (blob) => {
        if (cancelled) return
        if (!blob) {
          setBusy(false)
          setError('当前浏览器不支持该格式导出')
          return
        }
        const url = URL.createObjectURL(blob)
        setResult((prev) => {
          if (prev) URL.revokeObjectURL(prev.url)
          return { url, size: blob.size, width: canvas.width, height: canvas.height }
        })
        setBusy(false)
      },
      format,
      format === 'image/png' ? undefined : quality,
    )

    return () => {
      cancelled = true
    }
  }, [source, maxWidth, quality, format])

  const saving = source && result ? Math.max(0, Math.round((1 - result.size / source.size) * 100)) : 0
  const downloadName = source
    ? `${source.name.replace(/\.[^.]+$/, '')}-compressed.${EXT[format]}`
    : `compressed.${EXT[format]}`

  return (
    <ToolLayout title="图片压缩" description="图片不会上传，全部在本地 Canvas 中压缩；可调整尺寸、质量与导出格式">
      <Panel title="选择图片">
        <div
          className={`${styles.dropzone} ${dragging ? styles.dragging : ''}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            const file = event.dataTransfer.files[0]
            if (file) handleFile(file)
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click()
          }}
        >
          <span className={styles.dropIcon}>＋</span>
          <span className={styles.dropText}>点击选择图片，或把图片拖到这里</span>
          <span className={styles.dropHint}>支持 JPG / PNG / WebP，单张处理</span>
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
        <>
          <Panel title="压缩参数">
            <div className={styles.form}>
              <Field label="最大宽度（px）" hint="不放大，仅按比例缩小">
                <Input type="number" value={maxWidth} onChange={setMaxWidth} min={16} step={100} ariaLabel="最大宽度" />
              </Field>
              <Field label="导出格式">
                <Select value={format} onChange={setFormat} options={FORMATS} ariaLabel="导出格式" />
              </Field>
              <Field label={`质量：${Math.round(quality * 100)}%（PNG 不生效）`}>
                <Range value={quality} onChange={setQuality} min={0.1} max={1} step={0.05} ariaLabel="质量" />
              </Field>
            </div>
          </Panel>

          <div className={styles.compare}>
            <Panel title="原图">
              <div className={styles.preview}>
                <img src={source.url} alt="原图预览" />
              </div>
              <div className={styles.meta}>
                <span>{source.width} × {source.height}</span>
                <span>{formatSize(source.size)}</span>
              </div>
            </Panel>
            <Panel
              title={busy ? '压缩中…' : '压缩后'}
              action={
                result && (
                  <a className={styles.download} href={result.url} download={downloadName}>
                    下载
                  </a>
                )
              }
            >
              <div className={styles.preview}>
                {result ? <img src={result.url} alt="压缩后预览" /> : <span className={styles.pending}>处理中…</span>}
              </div>
              <div className={styles.meta}>
                <span>{result ? `${result.width} × ${result.height}` : '—'}</span>
                <span>{result ? formatSize(result.size) : '—'}</span>
                {result && (
                  <span className={`chip ${saving > 0 ? 'chip-ok' : ''}`}>
                    {saving > 0 ? `体积减少 ${saving}%` : '体积未减少'}
                  </span>
                )}
              </div>
            </Panel>
          </div>

          <div className={styles.tips}>
            提示：需要透明背景时选择 PNG；追求更小体积优先 WebP；JPG 会自动填充白色背景。
          </div>
        </>
      )}
    </ToolLayout>
  )
}
