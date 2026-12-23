import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Input, Select } from '../../shared/components/Controls'
import { downloadBlob } from '../../shared/lib/svg-export'

interface OgData {
  title: string
  subtitle: string
  brand: string
  tags: string
}

const SANS = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB",sans-serif'

const W = 1200
const H = 630

const LAYOUTS = [
  { value: 'split', label: '左文右图渐隐' },
  { value: 'center', label: '居中大字' },
  { value: 'tech', label: '深色科技' },
  { value: 'card', label: '卡片浮层' },
]

const COLORS = ['#0f766e', '#1d4ed8', '#7c3aed', '#be123c', '#ea580c', '#0f172a', '#0891b2', '#4d7c0f']

const rounded = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

const hexToRgba = (hex: string, alpha: number) => {
  const value = hex.replace('#', '')
  const bigint = parseInt(value.length === 3 ? value.split('').map((c) => c + c).join('') : value, 16)
  const r = (bigint >> 16) & 255
  const g = (bigint >> 8) & 255
  const b = bigint & 255
  return `rgba(${r},${g},${b},${alpha})`
}

/** 按最大宽度折行，并在超过最大行数时逐级缩小字号 */
const fitText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  baseSize: number,
  maxLines: number,
  weight: string,
  minSize = 30,
) => {
  let size = baseSize
  let lines: string[] = []
  while (size >= minSize) {
    ctx.font = `${weight} ${size}px ${SANS}`
    lines = []
    let line = ''
    Array.from(text).forEach((char) => {
      const test = line + char
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line)
        line = char
      } else {
        line = test
      }
    })
    if (line) lines.push(line)
    if (lines.length <= maxLines) break
    size -= 4
  }
  return { size, lines: lines.slice(0, maxLines) }
}

const drawChips = (
  ctx: CanvasRenderingContext2D,
  tags: string[],
  x: number,
  y: number,
  accent: string,
  dark: boolean,
  centerWidth?: number,
) => {
  const fontSize = 22
  ctx.font = `500 ${fontSize}px ${SANS}`
  const list = tags.filter(Boolean).slice(0, 4)
  const widths = list.map((tag) => ctx.measureText(tag).width + 34)
  const total = widths.reduce((sum, width) => sum + width, 0) + (list.length - 1) * 14
  let cursor = centerWidth ? centerWidth / 2 - total / 2 : x
  list.forEach((tag, index) => {
    const width = widths[index]
    ctx.fillStyle = dark ? hexToRgba(accent, 0.24) : hexToRgba(accent, 0.12)
    rounded(ctx, cursor, y, width, 42, 21)
    ctx.fill()
    ctx.fillStyle = dark ? '#e2f7f3' : accent
    ctx.textAlign = 'center'
    ctx.fillText(tag, cursor + width / 2, y + 27)
    cursor += width + 14
  })
  ctx.textAlign = 'left'
}

const drawCover = (ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) => {
  const scale = Math.max(w / img.width, h / img.height)
  const sw = w / scale
  const sh = h / scale
  const sx = (img.width - sw) / 2
  const sy = (img.height - sh) / 2
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
}

const draw = (canvas: HTMLCanvasElement, data: OgData, layout: string, accent: string, image: HTMLImageElement | null) => {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  canvas.width = W
  canvas.height = H
  ctx.clearRect(0, 0, W, H)
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'

  const tags = data.tags.split(/[,，、\s]+/).filter(Boolean)

  if (layout === 'split') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)
    if (image) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(560, 0, W - 560, H)
      ctx.clip()
      drawCover(ctx, image, 560, 0, W - 560, H)
      ctx.restore()
      const fade = ctx.createLinearGradient(500, 0, 820, 0)
      fade.addColorStop(0, 'rgba(255,255,255,1)')
      fade.addColorStop(0.55, 'rgba(255,255,255,0.72)')
      fade.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = fade
      ctx.fillRect(500, 0, 320, H)
    } else {
      const wash = ctx.createLinearGradient(460, 0, W, H)
      wash.addColorStop(0, hexToRgba(accent, 0.06))
      wash.addColorStop(1, hexToRgba(accent, 0.18))
      ctx.fillStyle = wash
      ctx.fillRect(460, 0, W - 460, H)
      ctx.strokeStyle = hexToRgba(accent, 0.25)
      ctx.lineWidth = 1
      for (let i = 0; i < 12; i++) {
        ctx.beginPath()
        ctx.moveTo(520 + i * 60, 0)
        ctx.lineTo(520 + i * 60 + 220, H)
        ctx.stroke()
      }
    }

    ctx.fillStyle = accent
    ctx.fillRect(72, 108, 64, 8)

    const { size, lines } = fitText(ctx, data.title, 430, 64, 3, '700')
    ctx.fillStyle = '#0f172a'
    lines.forEach((line, index) => {
      ctx.font = `700 ${size}px ${SANS}`
      ctx.fillText(line, 72, 186 + index * (size + 14))
    })

    if (data.subtitle) {
      ctx.fillStyle = '#475569'
      ctx.font = `400 26px ${SANS}`
      const startY = 186 + lines.length * (size + 14) + 26
      let line = ''
      let y = startY
      Array.from(data.subtitle).forEach((char) => {
        const test = line + char
        if (ctx.measureText(test).width > 430 && line) {
          ctx.fillText(line, 72, y)
          y += 38
          line = char
        } else {
          line = test
        }
      })
      if (line) ctx.fillText(line, 72, y)
    }

    drawChips(ctx, tags, 72, H - 158, accent, false)
    ctx.fillStyle = '#94a3b8'
    ctx.font = `500 24px ${SANS}`
    ctx.fillText(data.brand, 72, H - 62)
    return
  }

  if (layout === 'center') {
    const bg = ctx.createLinearGradient(0, 0, W, H)
    bg.addColorStop(0, '#f8fafc')
    bg.addColorStop(1, hexToRgba(accent, 0.1))
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    ctx.strokeStyle = hexToRgba(accent, 0.16)
    ctx.lineWidth = 2
    ctx.strokeRect(40, 40, W - 80, H - 80)

    ctx.textAlign = 'center'
    const { size, lines } = fitText(ctx, data.title, 920, 82, 3, '800')
    ctx.fillStyle = '#0b1220'
    const blockTop = H / 2 - (lines.length - 1) * (size + 18) / 2 - 60
    lines.forEach((line, index) => {
      ctx.font = `800 ${size}px ${SANS}`
      ctx.fillText(line, W / 2, blockTop + index * (size + 18))
    })

    ctx.fillStyle = accent
    ctx.fillRect(W / 2 - 46, blockTop + lines.length * (size + 18) + 2, 92, 6)

    if (data.subtitle) {
      ctx.fillStyle = '#475569'
      ctx.font = `400 28px ${SANS}`
      ctx.fillText(data.subtitle.slice(0, 40), W / 2, blockTop + lines.length * (size + 18) + 58)
    }

    drawChips(ctx, tags, 0, H - 168, accent, false, W)
    ctx.fillStyle = '#64748b'
    ctx.font = `500 24px ${SANS}`
    ctx.fillText(data.brand, W / 2, H - 92)
    ctx.textAlign = 'left'
    return
  }

  if (layout === 'tech') {
    ctx.fillStyle = '#060b16'
    ctx.fillRect(0, 0, W, H)
    const glow = ctx.createRadialGradient(W - 180, 40, 20, W - 180, 40, 720)
    glow.addColorStop(0, hexToRgba(accent, 0.55))
    glow.addColorStop(1, 'rgba(6,11,22,0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, W, H)

    ctx.strokeStyle = 'rgba(255,255,255,0.05)'
    ctx.lineWidth = 1
    for (let x = 0; x <= W; x += 48) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, H)
      ctx.stroke()
    }
    for (let y = 0; y <= H; y += 48) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(W, y)
      ctx.stroke()
    }

    if (image) {
      ctx.save()
      ctx.globalAlpha = 0.38
      drawCover(ctx, image, 620, 90, 500, 450)
      const fade = ctx.createLinearGradient(620, 0, 900, 0)
      fade.addColorStop(0, 'rgba(6,11,22,0.95)')
      fade.addColorStop(1, 'rgba(6,11,22,0)')
      ctx.globalAlpha = 1
      ctx.fillStyle = fade
      ctx.fillRect(600, 0, 320, H)
      ctx.restore()
    }

    ctx.fillStyle = accent
    ctx.font = `600 22px ${SANS}`
    ctx.fillText(data.brand.toUpperCase(), 80, 108)
    ctx.fillStyle = 'rgba(255,255,255,0.25)'
    ctx.fillRect(80, 128, 420, 1)

    const { size, lines } = fitText(ctx, data.title, 720, 70, 3, '800')
    ctx.fillStyle = '#f8fafc'
    lines.forEach((line, index) => {
      ctx.font = `800 ${size}px ${SANS}`
      ctx.fillText(line, 80, 234 + index * (size + 12))
    })

    if (data.subtitle) {
      ctx.fillStyle = 'rgba(226,232,240,0.72)'
      ctx.font = `400 26px ${SANS}`
      ctx.fillText(data.subtitle.slice(0, 34), 80, 234 + lines.length * (size + 12) + 30)
    }

    drawChips(ctx, tags, 80, H - 150, accent, true)

    ctx.strokeStyle = hexToRgba(accent, 0.7)
    ctx.lineWidth = 3
    const corner = (x: number, y: number, sx: number, sy: number) => {
      ctx.beginPath()
      ctx.moveTo(x + 40 * sx, y)
      ctx.lineTo(x, y)
      ctx.lineTo(x, y + 40 * sy)
      ctx.stroke()
    }
    corner(40, 40, 1, 1)
    corner(W - 40, H - 40, -1, -1)
    return
  }

  // card
  const page = ctx.createLinearGradient(0, 0, W, H)
  page.addColorStop(0, '#eef2f7')
  page.addColorStop(1, '#e2e8f0')
  ctx.fillStyle = page
  ctx.fillRect(0, 0, W, H)

  ctx.save()
  ctx.shadowColor = 'rgba(15,23,42,0.16)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 18
  ctx.fillStyle = '#ffffff'
  rounded(ctx, 76, 70, W - 152, H - 140, 26)
  ctx.fill()
  ctx.restore()

  ctx.save()
  rounded(ctx, 76, 70, W - 152, H - 140, 26)
  ctx.clip()
  if (image) {
    drawCover(ctx, image, W - 152 - 340 + 76, 70, 340, H - 140)
    const fade = ctx.createLinearGradient(W - 520, 0, W - 300, 0)
    fade.addColorStop(0, 'rgba(255,255,255,1)')
    fade.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = fade
    ctx.fillRect(W - 520, 70, 240, H - 140)
  }
  ctx.restore()

  ctx.fillStyle = accent
  rounded(ctx, 76, 70, 10, H - 140, 5)
  ctx.fill()

  const cardRight = image ? W - 480 : W - 180
  const { size, lines } = fitText(ctx, data.title, cardRight - 140, 60, 3, '700')
  ctx.fillStyle = '#0f172a'
  lines.forEach((line, index) => {
    ctx.font = `700 ${size}px ${SANS}`
    ctx.fillText(line, 136, 200 + index * (size + 12))
  })

  if (data.subtitle) {
    ctx.fillStyle = '#52637a'
    ctx.font = `400 26px ${SANS}`
    ctx.fillText(data.subtitle.slice(0, 30), 136, 200 + lines.length * (size + 12) + 30)
  }

  drawChips(ctx, tags, 136, H - 200, accent, false)
  ctx.fillStyle = '#64748b'
  ctx.font = `600 24px ${SANS}`
  ctx.fillText(data.brand, 136, H - 104)
}

export default function OgImageTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [data, setData] = useState<OgData>({
    title: '一套模板，搞定全部分享封面',
    subtitle: '标题、副标题、标签改完即出图，1200×630 平台不裁切',
    brand: '果果开发',
    tags: '工具, 前端, 效率',
  })
  const [layout, setLayout] = useState('split')
  const [accent, setAccent] = useState(COLORS[0])
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileMeta, setFileMeta] = useState('')

  const update = (key: keyof OgData, value: string) => setData((prev) => ({ ...prev, [key]: value }))

  useEffect(() => {
    if (canvasRef.current) draw(canvasRef.current, data, layout, accent, image)
  }, [data, layout, accent, image])

  const pick = (files: File[]) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setFileName(file.name)
      setFileMeta(`${img.width}×${img.height}`)
    }
    img.src = url
  }

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'og-1200x630.png')
    }, 'image/png')
  }

  return (
    <ToolLayout title="OG 分享图生成器" description="1200×630 标准分享尺寸，四套版式 + 可换底图，微信、X、Facebook 都不会裁掉标题">
      <Panel title="文案">
        <div className="grid2">
          <Field label="主标题" hint="建议 12–22 字，最多三行">
            <Input value={data.title} onChange={(value) => update('title', value)} placeholder="一套模板，搞定全部分享封面" />
          </Field>
          <Field label="副标题">
            <Input value={data.subtitle} onChange={(value) => update('subtitle', value)} placeholder="一句话说明价值" />
          </Field>
          <Field label="站名 / 作者">
            <Input value={data.brand} onChange={(value) => update('brand', value)} placeholder="果果开发" />
          </Field>
          <Field label="标签" hint="最多显示 4 个，逗号或空格分隔">
            <Input value={data.tags} onChange={(value) => update('tags', value)} placeholder="工具, 前端, 效率" />
          </Field>
          <Field label="版式">
            <Select value={layout} onChange={setLayout} options={LAYOUTS} />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
          <span className="faint" style={{ fontSize: 12 }}>主色</span>
          {COLORS.map((color) => (
            <button
              key={color}
              onClick={() => setAccent(color)}
              title={color}
              style={{
                width: 26,
                height: 26,
                borderRadius: 8,
                background: color,
                border: accent === color ? '2px solid var(--text)' : '2px solid transparent',
                cursor: 'pointer',
              }}
            />
          ))}
        </div>
      </Panel>

      <Panel title="底图（可选）" action={image ? <Button variant="ghost" onClick={() => { setImage(null); setFileName(''); setFileMeta('') }}>移除底图</Button> : undefined}>
        <FilePicker accept="image/*" label="选择一张配图" hint="不选也行，会自动用主色生成几何背景" iconName="image" fileName={fileName} fileMeta={fileMeta} onFiles={pick} />
      </Panel>

      <Panel title="预览" action={<Button onClick={download}>下载 PNG</Button>}>
        <canvas ref={canvasRef} style={{ width: '100%', maxWidth: 760, borderRadius: 12, boxShadow: '0 14px 36px rgba(15,23,42,0.22)', display: 'block' }} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>标题太长会自动折行并逐级缩小字号，兜底三行，不会被裁掉。</li>
          <li>底图按 cover 居中裁切，不会拉伸变形；深色科技版会把底图压暗做氛围。</li>
          <li>1200×630 是微信、X、Facebook 的推荐分享比例，1.91:1 也能安全兼容。</li>
          <li>要在网页里生效，把生成的图传到图床后填进 og:image 即可。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
