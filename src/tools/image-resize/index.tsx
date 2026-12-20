import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Range, Segmented, Select } from '../../shared/components/Controls'
import styles from './image-resize.module.css'

interface Source {
  name: string
  size: number
  url: string
  width: number
  height: number
  image: HTMLImageElement
}

type Format = 'image/png' | 'image/jpeg' | 'image/webp'

const FORMATS = [
  { value: 'image/png', label: 'PNG（支持透明）' },
  { value: 'image/jpeg', label: 'JPG' },
  { value: 'image/webp', label: 'WebP' },
]

const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

export default function ImageResizeTool() {
  const [source, setSource] = useState<Source | null>(null)
  const [width, setWidth] = useState('800')
  const [height, setHeight] = useState('600')
  const [lockRatio, setLockRatio] = useState(true)
  const [rotate, setRotate] = useState<'0' | '90' | '180' | '270'>('0')
  const [flipX, setFlipX] = useState(false)
  const [flipY, setFlipY] = useState(false)
  const [format, setFormat] = useState<Format>('image/png')
  const [quality, setQuality] = useState(0.9)
  const [result, setResult] = useState<{ url: string; size: number; width: number; height: number } | null>(null)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const resultRef = useRef<string | null>(null)

  useEffect(() => {
    return () => {
      if (source) URL.revokeObjectURL(source.url)
      if (resultRef.current) URL.revokeObjectURL(resultRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleFile = (file: File) => {
    setError('')
    if (!file.type.startsWith('image/')) {
      setError('请选择图片文件（JPG / PNG / WebP / GIF 首帧）')
      return
    }
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      setSource((prev) => {
        if (prev) URL.revokeObjectURL(prev.url)
        return { name: file.name, size: file.size, url, width: image.naturalWidth, height: image.naturalHeight, image }
      })
      setWidth(String(image.naturalWidth))
      setHeight(String(image.naturalHeight))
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
    const targetWidth = Math.max(1, Math.round(Number(width) || source.width))
    const targetHeight = Math.max(1, Math.round(Number(height) || source.height))
    const baseWidth = targetWidth
    const baseHeight = targetHeight
    const swapped = rotate === '90' || rotate === '270'
    const canvasWidth = swapped ? baseHeight : baseWidth
    const canvasHeight = swapped ? baseWidth : baseHeight

    const canvas = document.createElement('canvas')
    canvas.width = canvasWidth
    canvas.height = canvasHeight
    const context = canvas.getContext('2d')
    if (!context) return

    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    if (format === 'image/jpeg') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvasWidth, canvasHeight)
    }
    context.save()
    context.translate(canvasWidth / 2, canvasHeight / 2)
    context.rotate((Number(rotate) * Math.PI) / 180)
    context.scale(flipX ? -1 : 1, flipY ? -1 : 1)
    context.drawImage(source.image, -baseWidth / 2, -baseHeight / 2, baseWidth, baseHeight)
    context.restore()

    canvas.toBlob(
      (blob) => {
        if (cancelled || !blob) return
        const url = URL.createObjectURL(blob)
        if (resultRef.current) URL.revokeObjectURL(resultRef.current)
        resultRef.current = url
        setResult({ url, size: blob.size, width: canvasWidth, height: canvasHeight })
      },
      format,
      format === 'image/png' ? undefined : quality,
    )

    return () => {
      cancelled = true
    }
  }, [source, width, height, rotate, flipX, flipY, format, quality])

  const downloadName = source ? `${source.name.replace(/\.[^.]+$/, '')}-resized.${EXT[format]}` : `resized.${EXT[format]}`

  return (
    <ToolLayout
      title="图片缩放 / 旋转"
      description="改尺寸、转 90 度、镜像翻转都在本地 Canvas 完成；缩放采用高质量插值，不会上传图片"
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
          <span className={styles.dropHint}>JPG / PNG / WebP，单张处理</span>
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
          <Panel title="参数">
            <div className={styles.form}>
              <Field label="输出宽度（px）" hint={`原图 ${source.width} × ${source.height}`}>
                <Input
                  type="number"
                  value={width}
                  onChange={(value) => {
                    setWidth(value)
                    if (lockRatio && source) {
                      const numeric = Number(value)
                      if (numeric > 0) setHeight(String(Math.max(1, Math.round((numeric * source.height) / source.width))))
                    }
                  }}
                  min={1}
                  ariaLabel="输出宽度"
                />
              </Field>
              <Field label="输出高度（px）">
                <Input
                  type="number"
                  value={height}
                  onChange={(value) => {
                    setHeight(value)
                    if (lockRatio && source) {
                      const numeric = Number(value)
                      if (numeric > 0) setWidth(String(Math.max(1, Math.round((numeric * source.width) / source.height))))
                    }
                  }}
                  min={1}
                  ariaLabel="输出高度"
                />
              </Field>
              <Field label="锁定宽高比">
                <label className={styles.checkbox}>
                  <input type="checkbox" checked={lockRatio} onChange={(event) => setLockRatio(event.target.checked)} />
                  改一边自动同步另一边
                </label>
              </Field>
              <Field label="旋转">
                <Segmented
                  value={rotate}
                  onChange={setRotate}
                  options={[
                    { value: '0', label: '0°' },
                    { value: '90', label: '90°' },
                    { value: '180', label: '180°' },
                    { value: '270', label: '270°' },
                  ]}
                />
              </Field>
              <Field label="翻转">
                <div className="row">
                  <label className={styles.checkbox}>
                    <input type="checkbox" checked={flipX} onChange={(event) => setFlipX(event.target.checked)} />
                    水平
                  </label>
                  <label className={styles.checkbox}>
                    <input type="checkbox" checked={flipY} onChange={(event) => setFlipY(event.target.checked)} />
                    垂直
                  </label>
                </div>
              </Field>
              <Field label="导出格式">
                <Select value={format} onChange={(value) => setFormat(value as Format)} options={FORMATS} ariaLabel="导出格式" />
              </Field>
              {format !== 'image/png' && (
                <Field label={`质量：${Math.round(quality * 100)}%`}>
                  <Range value={quality} onChange={setQuality} min={0.3} max={1} step={0.05} ariaLabel="质量" />
                </Field>
              )}
            </div>
            {!lockRatio && (
              <p className={styles.note}>已关闭等比：宽高可分别设置，注意拉伸变形。</p>
            )}
          </Panel>

          <div className={styles.compare}>
            <Panel title="原图">
              <div className={styles.preview}>
                <img src={source.url} alt="原图" />
              </div>
              <div className={styles.meta}>
                <span>
                  {source.width} × {source.height}
                </span>
                <span>{formatSize(source.size)}</span>
              </div>
            </Panel>
            <Panel
              title="处理结果"
              action={
                result && (
                  <a className={styles.download} href={result.url} download={downloadName}>
                    下载
                  </a>
                )
              }
            >
              <div className={styles.preview}>
                {result ? <img src={result.url} alt="处理结果" /> : <span className={styles.pending}>处理中…</span>}
              </div>
              <div className={styles.meta}>
                <span>{result ? `${result.width} × ${result.height}` : '—'}</span>
                <span>{result ? formatSize(result.size) : '—'}</span>
              </div>
            </Panel>
          </div>
        </>
      )}
    </ToolLayout>
  )
}

