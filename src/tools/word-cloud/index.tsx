import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { wordFrequencies } from '../../shared/runtime/wordFreq'

const SAMPLE = `人工智能 正在 改变 内容创作 的 方式。人工智能 让 视频 剪辑 更 快，
但 内容 质量 仍然 取决于 人。好的 内容 需要 判断力，人工智能 提供 效率，
两者 结合 才能 做出 真正 好 的 作品。内容 平台 也 在 调整 推荐 规则。`

const PALETTES: { value: string; label: string; colors: string[] }[] = [
  { value: 'cool', label: '冷色调', colors: ['#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#06b6d4'] },
  { value: 'warm', label: '暖色调', colors: ['#f97316', '#ef4444', '#f59e0b', '#ec4899', '#e11d48'] },
  { value: 'mono', label: '墨色', colors: ['#111827', '#374151', '#4b5563', '#6b7280', '#1f2937'] },
  { value: 'green', label: '青绿', colors: ['#10b981', '#059669', '#14b8a6', '#65a30d', '#0d9488'] },
]

/** 简单的螺旋布局词云：按词频给字号，逐词找不重叠位置 */
function renderCloud(canvas: HTMLCanvasElement, words: { word: string; count: number }[], colors: string[], bg: string, maxFont: number) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const W = canvas.width
  const H = canvas.height
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)
  const boxes: { x: number; y: number; w: number; h: number }[] = []
  const maxCount = Math.max(1, ...words.map((w) => w.count))
  const minFont = Math.max(12, Math.round(maxFont * 0.28))

  words.forEach((item, index) => {
    const ratio = item.count / maxCount
    const size = Math.round(minFont + (maxFont - minFont) * Math.pow(ratio, 0.65))
    ctx.font = `700 ${size}px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif`
    const metrics = ctx.measureText(item.word)
    const w = metrics.width + 6
    const h = size * 1.25
    let placed = false
    for (let step = 0; step < 900 && !placed; step++) {
      const angle = step * 0.35
      const radius = step * 3.2
      const x = W / 2 + Math.cos(angle) * radius - w / 2
      const y = H / 2 + Math.sin(angle) * radius * 0.62 - h / 2
      if (x < 6 || y < 6 || x + w > W - 6 || y + h > H - 6) continue
      const hit = boxes.some((b) => x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y)
      if (hit) continue
      boxes.push({ x, y, w, h })
      ctx.fillStyle = colors[index % colors.length]
      ctx.fillText(item.word, x + 3, y + h * 0.78)
      placed = true
    }
  })
}

export default function WordCloudTool() {
  const [text, setText] = useState(SAMPLE)
  const [maxWords, setMaxWords] = useState(50)
  const [maxFont, setMaxFont] = useState(72)
  const [palette, setPalette] = useState('cool')
  const [bg, setBg] = useState('#ffffff')
  const [width, setWidth] = useState('1000')
  const [height, setHeight] = useState('620')
  const [stats, setStats] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const toast = useToast()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = Math.max(400, Math.min(2000, Number(width) || 1000))
    canvas.height = Math.max(300, Math.min(2000, Number(height) || 620))
    const words = wordFrequencies(text, 2, maxWords)
    const cols = PALETTES.find((p) => p.value === palette)?.colors ?? PALETTES[0].colors
    renderCloud(canvas, words, cols, bg, maxFont)
    setStats(words.length ? `${words.length} 个词 · 最高频「${words[0].word}」${words[0].count} 次` : '没有可用词频，换一段更长的文本试试')
  }, [text, maxWords, maxFont, palette, bg, width, height])

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) { toast('导出失败', 'error'); return }
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'word-cloud.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast('已下载 PNG', 'success')
    }, 'image/png')
  }

  return (
    <ToolLayout description="按词频生成词云图，中文自动分词、英文按单词统计，导出的 PNG 可直接做封面或配图">
      <Panel title="文本内容">
        <TextBox value={text} onChange={setText} rows={8} placeholder="粘贴一段文字，越长词频越稳定" mono={false} />
        <p className="faint" style={{ marginTop: 8 }}>{stats}</p>
      </Panel>

      <Panel title="样式参数">
        <div className="grid2">
          <Field label="最多显示词数">
            <div className="row" style={{ gap: 10, alignItems: 'center' }}>
              <Range value={maxWords} onChange={setMaxWords} min={10} max={100} step={5} ariaLabel="词数" />
              <span className="mono faint" style={{ minWidth: 32 }}>{maxWords}</span>
            </div>
          </Field>
          <Field label="最大字号">
            <div className="row" style={{ gap: 10, alignItems: 'center' }}>
              <Range value={maxFont} onChange={setMaxFont} min={40} max={140} step={4} ariaLabel="最大字号" />
              <span className="mono faint" style={{ minWidth: 32 }}>{maxFont}</span>
            </div>
          </Field>
          <Field label="配色">
            <Select value={palette} onChange={setPalette} options={PALETTES.map((p) => ({ value: p.value, label: p.label }))} ariaLabel="配色" />
          </Field>
          <Field label="背景色">
            <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} aria-label="背景色" />
          </Field>
          <Field label="画布宽度">
            <Input type="number" value={width} onChange={setWidth} min={400} max={2000} step={100} />
          </Field>
          <Field label="画布高度">
            <Input type="number" value={height} onChange={setHeight} min={300} max={2000} step={100} />
          </Field>
        </div>
      </Panel>

      <Panel title="预览" action={<Button onClick={download}>下载 PNG</Button>}>
        <div style={{ overflow: 'auto', textAlign: 'center' }}>
          <canvas ref={canvasRef} style={{ maxWidth: '100%', height: 'auto' }} />
        </div>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.7 }}>
          词频统计在本地完成，会自动过滤常见虚词、纯数字与单字；排版用螺旋填充，词越多越容易互相挤，可减少词数或调小字号。
        </p>
      </Panel>
    </ToolLayout>
  )
}
