import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, Segmented, Select } from '../../shared/components/Controls'
import styles from './image-watermark.module.css'

type Position = 'tl' | 'tc' | 'tr' | 'ml' | 'mc' | 'mr' | 'bl' | 'bc' | 'br'

const POSITIONS: { value: Position; label: string }[] = [
  { value: 'tl', label: '左上' },
  { value: 'tc', label: '中上' },
  { value: 'tr', label: '右上' },
  { value: 'ml', label: '左中' },
  { value: 'mc', label: '居中' },
  { value: 'mr', label: '右中' },
  { value: 'bl', label: '左下' },
  { value: 'bc', label: '中下' },
  { value: 'br', label: '右下' },
]

interface Source {
  name: string
  url: string
  width: number
  height: number
  image: HTMLImageElement
}

const FORMATS = [
  { value: 'image/png', label: 'PNG' },
  { value: 'image/jpeg', label: 'JPG' },
]

export default function ImageWatermarkTool() {
  const [source, setSource] = useState<Source | null>(null)
  const [text, setText] = useState('ToolHub 工具箱')
  const [fontRatio, setFontRatio] = useState(4)
  const [color, setColor] = useState('#ffffff')
  const [opacity, setOpacity] = useState(0.6)
  const [rotate, setRotate] = useState(-25)
  const [tile, setTile] = useState<'single' | 'tile'>('single')
  const [position, setPosition] = useState<Position>('br')
  const [format, setFormat] = useState('image/png')
  const [error, setError] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    return () => {
      if (source) URL.revokeObjectURL(source.url)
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
        return { name: file.name, url, width: image.naturalWidth, height: image.naturalHeight, image }
      })
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      setError('图片解析失败，请换一张试试')
    }
    image.src = url
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !source) return
    canvas.width = source.width
    canvas.height = source.height
    const context = canvas.getContext('2d')
    if (!context) return

    context.clearRect(0, 0, canvas.width, canvas.height)
    if (format === 'image/jpeg') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }
    context.drawImage(source.image, 0, 0)

    if (!text.trim()) return

    const fontSize = Math.max(10, Math.round((Math.min(source.width, source.height) * fontRatio) / 100))
    context.font = `600 ${fontSize}px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`
    context.fillStyle = color
    context.globalAlpha = opacity
    context.textBaseline = 'middle'

    if (tile === 'tile') {
      const stepX = Math.round(context.measureText(text).width) + fontSize * 3
      const stepY = fontSize * 4
      context.save()
      context.translate(source.width / 2, source.height / 2)
      context.rotate((rotate * Math.PI) / 180)
      context.textAlign = 'center'
      const half = Math.ceil(Math.hypot(source.width, source.height) / 2) + stepX
      for (let y = -half; y <= half; y += stepY) {
        for (let x = -half; x <= half; x += stepX) {
          context.fillText(text, x, y)
        }
      }
      context.restore()
      return
    }

    const pad = Math.round(Math.min(source.width, source.height) * 0.04)
    const textWidth = context.measureText(text).width
    const radians = (rotate * Math.PI) / 180
    const halfX = (Math.abs(textWidth * Math.cos(radians)) + Math.abs(fontSize * Math.sin(radians))) / 2
    const halfY = (Math.abs(textWidth * Math.sin(radians)) + Math.abs(fontSize * Math.cos(radians))) / 2
    const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max))

    const desiredX =
      position[1] === 'l' ? pad + halfX : position[1] === 'r' ? source.width - pad - halfX : source.width / 2
    const desiredY =
      position[0] === 't' ? pad + halfY : position[0] === 'b' ? source.height - pad - halfY : source.height / 2

    const centerX = clamp(desiredX, halfX + 1, source.width - halfX - 1)
    const centerY = clamp(desiredY, halfY + 1, source.height - halfY - 1)

    context.save()
    context.translate(centerX, centerY)
    context.rotate(radians)
    context.textAlign = 'center'
    context.fillText(text, 0, 0)
    context.restore()
  }, [source, text, fontRatio, color, opacity, rotate, tile, position, format])

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas || !source) return
    canvas.toBlob(
      (blob) => {
        if (!blob) return
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = `${source.name.replace(/\.[^.]+$/, '')}-watermark.${format === 'image/png' ? 'png' : 'jpg'}`
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 4000)
      },
      format,
      0.92,
    )
  }

  return (
    <ToolLayout
      title="图片加水印"
      description="给图片加一行版权文字或整图平铺水印，字号按图片比例自动换算，导出前不会上传任何数据"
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
          <span className={styles.dropHint}>JPG / PNG / WebP</span>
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
          <Panel title="水印参数">
            <div className={styles.form}>
              <Field label="水印文字">
                <Input value={text} onChange={setText} placeholder="不填则不加水印" ariaLabel="水印文字" />
              </Field>
              <Field label="字号" hint="占图片短边的百分比">
                <Range value={fontRatio} onChange={setFontRatio} min={1} max={12} step={0.5} ariaLabel="字号" />
              </Field>
              <Field label="颜色">
                <div className="row">
                  <input
                    className={styles.color}
                    type="color"
                    value={color}
                    aria-label="水印颜色"
                    onChange={(event) => setColor(event.target.value)}
                  />
                  <Input value={color} onChange={setColor} ariaLabel="颜色值" />
                </div>
              </Field>
              <Field label={`不透明度：${Math.round(opacity * 100)}%`}>
                <Range value={opacity} onChange={setOpacity} min={0.05} max={1} step={0.05} ariaLabel="不透明度" />
              </Field>
              <Field label="旋转角度">
                <Range value={rotate} onChange={setRotate} min={-90} max={90} step={5} ariaLabel="旋转角度" />
              </Field>
              <Field label="排布">
                <Segmented
                  value={tile}
                  onChange={setTile}
                  options={[
                    { value: 'single', label: '单个' },
                    { value: 'tile', label: '平铺' },
                  ]}
                />
              </Field>
            </div>
            {tile === 'single' && (
              <div className={styles.positions}>
                {POSITIONS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={`${styles.posBtn} ${position === item.value ? styles.posActive : ''}`}
                    onClick={() => setPosition(item.value)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </Panel>

          <Panel
            title="预览"
            action={
              <div className="row">
                <Select
                  value={format}
                  onChange={setFormat}
                  options={FORMATS}
                  ariaLabel="导出格式"
                  style={{ minWidth: 90 }}
                />
                <Button onClick={download}>下载图片</Button>
              </div>
            }
          >
            <div className={styles.preview}>
              <canvas ref={canvasRef} className={styles.canvas} />
            </div>
            <div className={styles.meta}>
              <span>
                {source.width} × {source.height}
              </span>
              <span className={styles.tip}>JPG 会填充白底；需要透明背景请选 PNG</span>
            </div>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
