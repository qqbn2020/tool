import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, Select } from '../../shared/components/Controls'
import FilePicker from '../../shared/components/FilePicker'
import { copyText } from '../../shared/lib/clipboard'
import { ringsToPath, traceMask } from './trace'

interface TraceOutput {
  svg: string
  path: string
  rings: number
  points: number
}

const DETAILS: { value: string; label: string; size: number }[] = [
  { value: '200', label: '200px（极简 / 快）', size: 200 },
  { value: '320', label: '320px（推荐）', size: 320 },
  { value: '480', label: '480px（较细）', size: 480 },
  { value: '700', label: '700px（精细 / 慢）', size: 700 },
]

/** Otsu 自动阈值 */
function otsu(gray: Uint8Array): number {
  const hist = new Array(256).fill(0)
  for (const value of gray) hist[value] += 1
  const total = gray.length
  let sum = 0
  for (let i = 0; i < 256; i++) sum += i * hist[i]
  let sumB = 0
  let weightB = 0
  let best = 0
  let threshold = 128
  for (let t = 0; t < 256; t++) {
    weightB += hist[t]
    if (weightB === 0) continue
    const weightF = total - weightB
    if (weightF === 0) break
    sumB += t * hist[t]
    const meanB = sumB / weightB
    const meanF = (sum - sumB) / weightF
    const between = weightB * weightF * (meanB - meanF) ** 2
    if (between > best) {
      best = between
      threshold = t
    }
  }
  return threshold
}

export default function ImageTraceSvgTool() {
  const [fileName, setFileName] = useState('')
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [detail, setDetail] = useState('320')
  const [autoThreshold, setAutoThreshold] = useState('on')
  const [threshold, setThreshold] = useState(128)
  const [invert, setInvert] = useState('off')
  const [simplifyLevel, setSimplifyLevel] = useState(1.2)
  const [style, setStyle] = useState('fill')
  const [fill, setFill] = useState('#111827')
  const [output, setOutput] = useState<TraceOutput | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  const loadFile = (file: File) => {
    setFileName(file.name)
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      setImg(image)
      setOutput(null)
      // 载入后自动算一次自动阈值，方便直接出图
      const scale = Math.min(1, 320 / image.naturalWidth)
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const gray = new Uint8Array(canvas.width * canvas.height)
      for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
        gray[i] = Math.round(data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114)
      }
      setThreshold(otsu(gray))
    }
    image.src = url
  }

  const trace = async () => {
    if (!img) return
    setBusy(true)
    try {
      await new Promise((resolve) => setTimeout(resolve, 20))
      const detailSize = Number(DETAILS.find((item) => item.value === detail)?.size ?? 320)
      const scale = Math.min(1, detailSize / Math.max(img.naturalWidth, img.naturalHeight))
      const width = Math.max(8, Math.round(img.naturalWidth * scale))
      const height = Math.max(8, Math.round(img.naturalHeight * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.imageSmoothingQuality = 'high'
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, width, height)
      ctx.drawImage(img, 0, 0, width, height)
      const { data } = ctx.getImageData(0, 0, width, height)
      const gray = new Uint8Array(width * height)
      for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
        gray[i] = data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114
      }
      const limit = autoThreshold === 'on' ? otsu(gray) : threshold
      const mask = new Uint8Array(width * height)
      for (let i = 0; i < gray.length; i++) {
        const inside = invert === 'on' ? gray[i] >= limit : gray[i] < limit
        mask[i] = inside ? 1 : 0
      }
      const rings = traceMask(mask, width, height, simplifyLevel)
      const path = ringsToPath(rings)
      const points = rings.reduce((sum, ring) => sum + ring.length, 0)
      const fillAttr = style === 'stroke' ? 'none' : fill
      const strokeAttr = style === 'stroke' ? ` stroke="${fill}" stroke-width="${Math.max(0.6, width / 400)}"` : ''
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><path d="${path}" fill="${fillAttr}" fill-rule="evenodd"${strokeAttr}/></svg>`
      setOutput({ svg, path, rings: rings.length, points })
    } finally {
      setBusy(false)
    }
  }

  const download = () => {
    if (!output) return
    const blob = new Blob([output.svg], { type: 'image/svg+xml' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'traced.svg'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 4000)
  }

  return (
    <ToolLayout title="图片转 SVG 描摹" description="按亮度阈值提取轮廓并简化成矢量路径，印章、Logo、剪影、手写字都能转成可无限放大的 SVG">
      <Panel title="选择图片">
        <FilePicker
          accept="image/*"
          iconName="image"
          label="选择图片"
          hint="主体与背景反差越大，描摹效果越好"
          fileName={fileName}
          fileMeta={img ? `${img.naturalWidth} × ${img.naturalHeight}` : undefined}
          onFiles={(files) => loadFile(files[0])}
        />
      </Panel>

      <Panel title="描摹参数">
        <div className="grid2">
          <Field label="细节精度">
            <Select value={detail} onChange={(value) => { setDetail(value); setOutput(null) }} options={DETAILS.map((item) => ({ value: item.value, label: item.label }))} />
          </Field>
          <Field label="阈值来源">
            <Select
              value={autoThreshold}
              onChange={(value) => { setAutoThreshold(value); setOutput(null) }}
              options={[
                { value: 'on', label: '自动（Otsu）' },
                { value: 'off', label: '手动指定' },
              ]}
            />
          </Field>
          <Field label="反相" hint="深色背景 + 亮色主体时开启">
            <Select
              value={invert}
              onChange={(value) => { setInvert(value); setOutput(null) }}
              options={[
                { value: 'off', label: '深色为前景' },
                { value: 'on', label: '亮色为前景' },
              ]}
            />
          </Field>
          <Field label="输出样式">
            <Select
              value={style}
              onChange={(value) => { setStyle(value); setOutput(null) }}
              options={[
                { value: 'fill', label: '实心填充' },
                { value: 'stroke', label: '只描边' },
              ]}
            />
          </Field>
          <Field label="颜色">
            <Input value={fill} onChange={(value) => { setFill(value); setOutput(null) }} placeholder="#111827" />
          </Field>
        </div>
        {autoThreshold === 'off' && (
          <Field label={`阈值 ${threshold}`} hint="低于该亮度算前景">
            <Range value={threshold} onChange={(value) => { setThreshold(value); setOutput(null) }} min={1} max={254} step={1} ariaLabel="阈值" />
          </Field>
        )}
        <Field label={`简化程度 ${simplifyLevel}`} hint="越大线条越简洁、点越少；越小越贴近原轮廓">
          <Range value={simplifyLevel} onChange={(value) => { setSimplifyLevel(value); setOutput(null) }} min={0} max={5} step={0.2} ariaLabel="简化程度" />
        </Field>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={trace} disabled={!img || busy}>{busy ? '描摹中…' : '生成 SVG'}</Button>
          <Button variant="ghost" onClick={download} disabled={!output}>下载 SVG</Button>
          <Button
            variant="ghost"
            onClick={async () => {
              if (!output) return
              const ok = await copyText(output.path)
              setCopied(ok)
              setTimeout(() => setCopied(false), 1600)
            }}
            disabled={!output}
          >
            {copied ? '已复制 path' : '复制 path 数据'}
          </Button>
        </div>
      </Panel>

      <Panel
        title="矢量预览"
        action={<span className="chip">{output ? `${output.rings} 个轮廓 · ${output.points} 个节点` : '未生成'}</span>}
      >
        {output ? (
          <div
            style={{
              padding: 16,
              borderRadius: 10,
              border: '1px solid var(--border)',
              background:
                'repeating-conic-gradient(var(--surface-2) 0% 25%, var(--surface) 0% 50%) 50% / 18px 18px',
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(output.svg)}`} alt="SVG 描摹结果" style={{ maxWidth: '100%', maxHeight: 420 }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>选图后点「生成 SVG」，背景棋盘格表示透明区域</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>处理流程：缩放到目标精度 → 灰度 → 阈值二值化 → 提轮廓 → RDP 简化 → 拼成 SVG path。</li>
          <li>填色用 evenodd 规则，所以镂空区域会自然留空，印章、镂空 Logo 效果最好。</li>
          <li>照片这类连续色调素材只能得到剪影效果；需要多色矢量化请分层处理。</li>
          <li>输出的 SVG 可直接放进设计软件继续编辑，节点数越少越好改。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
