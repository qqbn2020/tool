import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, Select } from '../../shared/components/Controls'
import FilePicker from '../../shared/components/FilePicker'
import { formatFileSize } from '../../shared/lib/file-size'

const SIZES: { value: string; label: string; w: number; h: number }[] = [
  { value: '1inch', label: '一寸 295 × 413', w: 295, h: 413 },
  { value: '2inch', label: '二寸 413 × 579', w: 413, h: 579 },
  { value: 'small2', label: '小二寸 413 × 531', w: 413, h: 531 },
  { value: 'big1', label: '大一寸 390 × 567', w: 390, h: 567 },
  { value: 'screen', label: '电子档 600 × 800', w: 600, h: 800 },
  { value: 'keep', label: '保持原比例（只换底）', w: 0, h: 0 },
]

const COLORS: { value: string; label: string }[] = [
  { value: '#438edb', label: '标准蓝底' },
  { value: '#d9001b', label: '标准红底' },
  { value: '#ffffff', label: '纯白底' },
  { value: '#c8cdd4', label: '浅灰底' },
  { value: '#7cb2e8', label: '浅蓝渐变' },
  { value: 'custom', label: '自定义颜色' },
]

const hexToRgb = (hex: string): [number, number, number] => {
  const clean = hex.replace('#', '').trim()
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const value = Number.parseInt(full || 'ffffff', 16)
  if (!Number.isFinite(value)) return [255, 255, 255]
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

/** 从四边向内洪水填充，得到背景掩码（1 表示背景） */
function floodBackground(data: Uint8ClampedArray, width: number, height: number, tolerance: number): Uint8Array {
  const mask = new Uint8Array(width * height)
  // 以四条边的平均色作为背景基准色
  let sr = 0
  let sg = 0
  let sb = 0
  let count = 0
  const sample = (x: number, y: number) => {
    const p = (y * width + x) * 4
    sr += data[p]
    sg += data[p + 1]
    sb += data[p + 2]
    count += 1
  }
  for (let x = 0; x < width; x++) {
    sample(x, 0)
    sample(x, height - 1)
  }
  for (let y = 0; y < height; y++) {
    sample(0, y)
    sample(width - 1, y)
  }
  const baseR = sr / count
  const baseG = sg / count
  const baseB = sb / count
  const limit = tolerance * tolerance * 3

  const stack: number[] = []
  const push = (x: number, y: number) => {
    const index = y * width + x
    if (mask[index]) return
    const p = index * 4
    if (data[p + 3] < 32) {
      mask[index] = 1
      stack.push(index)
      return
    }
    const dr = data[p] - baseR
    const dg = data[p + 1] - baseG
    const db = data[p + 2] - baseB
    if (dr * dr + dg * dg + db * db > limit) return
    mask[index] = 1
    stack.push(index)
  }
  for (let x = 0; x < width; x++) {
    push(x, 0)
    push(x, height - 1)
  }
  for (let y = 0; y < height; y++) {
    push(0, y)
    push(width - 1, y)
  }
  while (stack.length > 0) {
    const index = stack.pop() as number
    const x = index % width
    const y = (index - x) / width
    if (x > 0) push(x - 1, y)
    if (x < width - 1) push(x + 1, y)
    if (y > 0) push(x, y - 1)
    if (y < height - 1) push(x, y + 1)
  }
  return mask
}

/** 掩码做盒式模糊，得到软边 */
function softenMask(mask: Uint8Array, width: number, height: number, radius: number): Float32Array {
  const src = Float32Array.from(mask)
  if (radius <= 0) return src
  const temp = new Float32Array(width * height)
  const out = new Float32Array(width * height)
  for (let y = 0; y < height; y++) {
    let sum = 0
    for (let x = -radius; x <= radius; x++) sum += src[y * width + Math.min(width - 1, Math.max(0, x))]
    const span = radius * 2 + 1
    for (let x = 0; x < width; x++) {
      temp[y * width + x] = sum / span
      const add = src[y * width + Math.min(width - 1, x + radius + 1)]
      const sub = src[y * width + Math.min(width - 1, Math.max(0, x - radius))]
      sum += add - sub
    }
  }
  for (let x = 0; x < width; x++) {
    let sum = 0
    for (let y = -radius; y <= radius; y++) sum += temp[Math.min(height - 1, Math.max(0, y)) * width + x]
    const span = radius * 2 + 1
    for (let y = 0; y < height; y++) {
      out[y * width + x] = sum / span
      const add = temp[Math.min(height - 1, y + radius + 1) * width + x]
      const sub = temp[Math.min(height - 1, Math.max(0, y - radius)) * width + x]
      sum += add - sub
    }
  }
  return out
}

export default function IdPhotoBgTool() {
  const [fileName, setFileName] = useState('')
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [preset, setPreset] = useState('1inch')
  const [colorKey, setColorKey] = useState('#438edb')
  const [custom, setCustom] = useState('#438edb')
  const [tolerance, setTolerance] = useState(48)
  const [feather, setFeather] = useState(2)
  const [keepBg, setKeepBg] = useState('off')
  const [result, setResult] = useState<{ url: string; bytes: number; w: number; h: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const urlRef = useRef('')

  useEffect(() => () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
  }, [])

  const loadFile = (file: File) => {
    setFileName(file.name)
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      setImg(image)
      setResult(null)
    }
    image.src = url
  }

  const run = async () => {
    if (!img) return
    setBusy(true)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0)
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const bgColor = hexToRgb(colorKey === 'custom' ? custom : colorKey)

      if (keepBg === 'off') {
        const mask = floodBackground(imageData.data, canvas.width, canvas.height, tolerance)
        const soft = softenMask(mask, canvas.width, canvas.height, feather)
        const data = imageData.data
        const gradient = colorKey === '#7cb2e8'
        for (let y = 0; y < canvas.height; y++) {
          const rowRatio = y / Math.max(1, canvas.height - 1)
          const shade = gradient ? 0.82 + rowRatio * 0.18 : 1
          const br = Math.min(255, bgColor[0] * shade)
          const bg = Math.min(255, bgColor[1] * shade)
          const bb = Math.min(255, bgColor[2] * shade)
          for (let x = 0; x < canvas.width; x++) {
            const index = y * canvas.width + x
            const alpha = Math.max(0, Math.min(1, soft[index]))
            if (alpha <= 0) continue
            const p = index * 4
            data[p] = data[p] * (1 - alpha) + br * alpha
            data[p + 1] = data[p + 1] * (1 - alpha) + bg * alpha
            data[p + 2] = data[p + 2] * (1 - alpha) + bb * alpha
            data[p + 3] = 255
          }
        }
        ctx.putImageData(imageData, 0, 0)
      }

      // 裁成标准尺寸（居中，略微偏上保留头部）
      const size = SIZES.find((item) => item.value === preset) ?? SIZES[0]
      let outW = canvas.width
      let outH = canvas.height
      let sx = 0
      let sy = 0
      if (size.w > 0) {
        const targetRatio = size.w / size.h
        const sourceRatio = canvas.width / canvas.height
        if (sourceRatio > targetRatio) {
          outW = Math.round(canvas.height * targetRatio)
          outH = canvas.height
          sx = Math.round((canvas.width - outW) / 2)
        } else {
          outW = canvas.width
          outH = Math.round(canvas.width / targetRatio)
          sy = Math.round((canvas.height - outH) * 0.35)
        }
      }
      const out = document.createElement('canvas')
      out.width = size.w > 0 ? size.w : outW
      out.height = size.h > 0 ? size.h : outH
      const octx = out.getContext('2d')
      if (!octx) return
      octx.imageSmoothingQuality = 'high'
      octx.drawImage(canvas, sx, sy, outW, outH, 0, 0, out.width, out.height)

      const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, 'image/jpeg', 0.94))
      if (!blob) return
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      const url = URL.createObjectURL(blob)
      urlRef.current = url
      setResult({ url, bytes: blob.size, w: out.width, h: out.height })
    } finally {
      setBusy(false)
    }
  }

  const download = () => {
    if (!result) return
    const link = document.createElement('a')
    link.href = result.url
    link.download = `id-photo-${result.w}x${result.h}.jpg`
    link.click()
  }

  return (
    <ToolLayout title="证件照换底色" description="自动识别纯色背景并替换成蓝底/红底/白底，同时裁成一寸、二寸等标准尺寸">
      <Panel title="选择照片">
        <FilePicker
          accept="image/*"
          iconName="image"
          label="选择照片"
          hint="建议原图背景干净、人物与背景色差明显"
          fileName={fileName}
          fileMeta={img ? `${img.naturalWidth} × ${img.naturalHeight}` : undefined}
          onFiles={(files) => loadFile(files[0])}
        />
      </Panel>

      <Panel title="换底设置">
        <div className="grid2">
          <Field label="证件照尺寸">
            <Select value={preset} onChange={(value) => { setPreset(value); setResult(null) }} options={SIZES.map((item) => ({ value: item.value, label: item.label }))} />
          </Field>
          <Field label="背景颜色">
            <Select value={colorKey} onChange={(value) => { setColorKey(value); setResult(null) }} options={COLORS} />
          </Field>
          {colorKey === 'custom' && (
            <Field label="自定义颜色" hint="十六进制，例如 #2b6cb0">
              <Input value={custom} onChange={(value) => { setCustom(value); setResult(null) }} placeholder="#438edb" />
            </Field>
          )}
          <Field label="是否保留原背景">
            <Select
              value={keepBg}
              onChange={(value) => { setKeepBg(value); setResult(null) }}
              options={[
                { value: 'off', label: '换底色' },
                { value: 'on', label: '保留原背景（只裁剪）' },
              ]}
            />
          </Field>
        </div>
        <Field label={`颜色容差 ${tolerance}`} hint="背景没换干净就调大；人物边缘被啃掉就调小">
          <Range value={tolerance} onChange={(value) => { setTolerance(value); setResult(null) }} min={10} max={120} step={2} ariaLabel="颜色容差" />
        </Field>
        <Field label={`边缘羽化 ${feather}px`} hint="让头发与背景交界更自然，0 为硬边">
          <Range value={feather} onChange={(value) => { setFeather(value); setResult(null) }} min={0} max={8} step={1} ariaLabel="边缘羽化" />
        </Field>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={run} disabled={!img || busy}>{busy ? '处理中…' : '生成证件照'}</Button>
          <Button variant="ghost" onClick={download} disabled={!result}>下载 JPG</Button>
        </div>
      </Panel>

      <Panel
        title="效果"
        action={<span className="chip">{result ? `${result.w} × ${result.h} · ${formatFileSize(result.bytes)}` : '未生成'}</span>}
      >
        <div className="row" style={{ alignItems: 'flex-start', gap: 20 }}>
          {img && (
            <div>
              <div className="faint" style={{ fontSize: 12, marginBottom: 6 }}>原图</div>
              <img src={img.src} alt="原图" style={{ maxWidth: 220, maxHeight: 300, borderRadius: 8, border: '1px solid var(--border)' }} />
            </div>
          )}
          {result ? (
            <div>
              <div className="faint" style={{ fontSize: 12, marginBottom: 6 }}>结果</div>
              <img src={result.url} alt="证件照结果" style={{ maxWidth: 220, maxHeight: 300, borderRadius: 8, border: '1px solid var(--border)' }} />
            </div>
          ) : (
            <div className="faint" style={{ fontSize: 13 }}>点「生成证件照」查看效果</div>
          )}
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>算法从四条边向内洪水填充，只有与边缘背景色接近的连通区域会被替换，人物主体不受影响。</li>
          <li>背景是渐变、光影不均时容差要调大；发丝被吃掉就把容差调小并加一点羽化。</li>
          <li>复杂背景（街景、室内）无法自动识别，建议先用专业工具抠图后再用本工具补底色。</li>
          <li>输出 94% 质量 JPG，符合大多数报名系统对证件照的格式要求。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
