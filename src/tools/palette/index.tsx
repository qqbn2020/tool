import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Range } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './palette.module.css'

interface Source {
  name: string
  url: string
  width: number
  height: number
  image: HTMLImageElement
}

interface Swatch {
  hex: string
  share: number
}

const toHex = (value: number) => value.toString(16).padStart(2, '0')

function rgbToHex(r: number, g: number, b: number): string {
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const red = r / 255
  const green = g / 255
  const blue = b / 255
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const lightness = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: Math.round(lightness * 100) }
  const delta = max - min
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min)
  let hue = 0
  if (max === red) hue = ((green - blue) / delta + (green < blue ? 6 : 0)) / 6
  else if (max === green) hue = ((blue - red) / delta + 2) / 6
  else hue = ((red - green) / delta + 4) / 6
  return { h: Math.round(hue * 360), s: Math.round(saturation * 100), l: Math.round(lightness * 100) }
}

function distance(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }): number {
  return Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b)
}

function extractPalette(data: ImageData, limit: number): Swatch[] {
  const buckets = new Map<number, { r: number; g: number; b: number; count: number }>()
  const pixels = data.data
  const step = 4 * Math.max(1, Math.round((data.width * data.height) / 40000))
  let total = 0

  for (let index = 0; index < pixels.length; index += step) {
    const alpha = pixels[index + 3]
    if (alpha < 128) continue
    const r = pixels[index]
    const g = pixels[index + 1]
    const b = pixels[index + 2]
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
    const bucket = buckets.get(key)
    if (bucket) {
      bucket.r += r
      bucket.g += g
      bucket.b += b
      bucket.count++
    } else {
      buckets.set(key, { r, g, b, count: 1 })
    }
    total++
  }

  const sorted = Array.from(buckets.values())
    .map((bucket) => ({ r: bucket.r / bucket.count, g: bucket.g / bucket.count, b: bucket.b / bucket.count, count: bucket.count }))
    .sort((left, right) => right.count - left.count)

  const picked: Swatch[] = []
  for (const candidate of sorted) {
    if (picked.length >= limit) break
    const near = picked.some((swatch) => {
      const r = parseInt(swatch.hex.slice(1, 3), 16)
      const g = parseInt(swatch.hex.slice(3, 5), 16)
      const b = parseInt(swatch.hex.slice(5, 7), 16)
      return distance({ r, g, b }, candidate) < 40
    })
    if (near) continue
    picked.push({
      hex: rgbToHex(Math.round(candidate.r), Math.round(candidate.g), Math.round(candidate.b)),
      share: total > 0 ? Math.round((candidate.count / total) * 1000) / 10 : 0,
    })
  }
  return picked
}

export default function PaletteTool() {
  const [source, setSource] = useState<Source | null>(null)
  const [swatches, setSwatches] = useState<Swatch[]>([])
  const [picked, setPicked] = useState<{ hex: string; rgb: string; hsl: string } | null>(null)
  const [limit, setLimit] = useState(8)
  const [error, setError] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const toast = useToast()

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
      setPicked(null)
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
    const maxWidth = 900
    const scale = Math.min(1, maxWidth / source.width)
    canvas.width = Math.round(source.width * scale)
    canvas.height = Math.round(source.height * scale)
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) return
    context.drawImage(source.image, 0, 0, canvas.width, canvas.height)
    const data = context.getImageData(0, 0, canvas.width, canvas.height)
    setSwatches(extractPalette(data, limit))
  }, [source, limit])

  const pickAt = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = Math.round(((event.clientX - rect.left) / rect.width) * canvas.width)
    const y = Math.round(((event.clientY - rect.top) / rect.height) * canvas.height)
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) return
    const [r, g, b] = context.getImageData(Math.min(x, canvas.width - 1), Math.min(y, canvas.height - 1), 1, 1).data
    const hsl = rgbToHsl(r, g, b)
    setPicked({
      hex: rgbToHex(r, g, b),
      rgb: `rgb(${r}, ${g}, ${b})`,
      hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
    })
  }

  const copy = async (text: string) => {
    if (await copyText(text)) toast(`已复制 ${text}`, 'success')
    else toast('复制失败', 'error')
  }

  return (
    <ToolLayout
      title="图片取色 / 主色提取"
      description="点图片任意位置吸色，顺手拿到 HEX、RGB、HSL；同时自动抽出主色板，方便定主题色"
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
          <span className={styles.dropHint}>选中后可以直接在图上点击取色</span>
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
        <Panel
          title="图片"
          action={
            <Field label={`主色数量：${limit}`}>
              <Range value={limit} onChange={setLimit} min={3} max={12} step={1} ariaLabel="主色数量" />
            </Field>
          }
        >
          <div className={styles.canvasWrap}>
            <canvas ref={canvasRef} className={styles.canvas} onClick={pickAt} />
            <span className={styles.hint}>点击图中任意位置取色</span>
          </div>
          {picked && (
            <div className={styles.picked}>
              <span className={styles.pickedChip} style={{ background: picked.hex }} />
              {[picked.hex, picked.rgb, picked.hsl].map((value) => (
                <button key={value} type="button" className={styles.valueBtn} onClick={() => copy(value)}>
                  {value}
                </button>
              ))}
            </div>
          )}
        </Panel>
      )}

      {swatches.length > 0 && (
        <Panel title="主色板" action={<span className="faint" style={{ fontSize: 12 }}>点击色块复制 HEX</span>}>
          <div className={styles.swatches}>
            {swatches.map((swatch) => (
              <button key={swatch.hex} type="button" className={styles.swatch} onClick={() => copy(swatch.hex)}>
                <span className={styles.swatchColor} style={{ background: swatch.hex }} />
                <span className={styles.swatchHex}>{swatch.hex}</span>
                <span className={styles.swatchShare}>{swatch.share}%</span>
              </button>
            ))}
          </div>
        </Panel>
      )}
    </ToolLayout>
  )
}

