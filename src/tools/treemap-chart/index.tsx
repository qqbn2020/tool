import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select, TextBox } from '../../shared/components/Controls'
import { downloadSvgFile, downloadSvgPng, escapeXml } from '../../shared/lib/svg-export'

interface Item {
  name: string
  value: number
}

interface Rect {
  name: string
  value: number
  x: number
  y: number
  w: number
  h: number
}

const PALETTE = ['#16a34a', '#0ea5e9', '#6366f1', '#f59e0b', '#ef4444', '#14b8a6', '#a855f7', '#f97316', '#64748b', '#0f766e']

const SAMPLE = [
  '会员订阅, 420000',
  '广告投放, 260000',
  '电商佣金, 180000',
  '企业服务, 120000',
  '增值道具, 90000',
  '技术服务, 64000',
  '内容付费, 38000',
  '其他收入, 21000',
].join('\n')

/** squarified treemap：按行铺，始终让矩形尽量接近正方形 */
const squarify = (items: Item[], x: number, y: number, w: number, h: number): Rect[] => {
  const total = items.reduce((sum, item) => sum + item.value, 0)
  if (total <= 0) return []
  const unit = (w * h) / total
  const queue = items
    .filter((item) => item.value > 0)
    .map((item) => ({ ...item, area: item.value * unit }))
    .sort((a, b) => b.area - a.area)

  const out: Rect[] = []
  let cx = x
  let cy = y
  let cw = w
  let ch = h
  let index = 0

  while (index < queue.length) {
    const vertical = cw >= ch
    const side = vertical ? ch : cw
    let rowSum = 0
    let bestCount = 1
    let bestWorst = Infinity

    for (let k = index; k < queue.length; k++) {
      const trial = rowSum + queue[k].area
      const t = trial / side
      let worst = 0
      for (let m = index; m <= k; m++) {
        const thin = queue[m].area / t
        worst = Math.max(worst, t / thin, thin / t)
      }
      if (worst <= bestWorst) {
        bestWorst = worst
        rowSum = trial
        bestCount = k - index + 1
      } else {
        break
      }
    }

    const thickness = Math.min(rowSum / side, vertical ? cw : ch)
    let cursor = vertical ? cy : cx
    for (let m = index; m < index + bestCount; m++) {
      const item = queue[m]
      const length = item.area / Math.max(thickness, 0.0001)
      if (vertical) {
        out.push({ name: item.name, value: item.value, x: cx, y: cursor, w: thickness, h: length })
        cursor += length
      } else {
        out.push({ name: item.name, value: item.value, x: cursor, y: cy, w: length, h: thickness })
        cursor += length
      }
    }

    if (vertical) {
      cx += thickness
      cw -= thickness
    } else {
      cy += thickness
      ch -= thickness
    }
    index += bestCount
    if (cw <= 0.5 || ch <= 0.5) break
  }

  return out
}

export default function TreemapChartTool() {
  const [text, setText] = useState(SAMPLE)
  const [title, setTitle] = useState('收入构成')
  const [showValue, setShowValue] = useState('on')
  const [gap, setGap] = useState('3')
  const [svg, setSvg] = useState('')

  const parsed = useMemo(() => {
    const items: Item[] = []
    const errors: string[] = []
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line, index) => {
        const cells = line.split(/[,，\t|]+/).map((cell) => cell.trim())
        if (cells.length < 2) {
          errors.push(`第 ${index + 1} 行缺少数值：${line}`)
          return
        }
        const value = Number(cells[1].replace(/[^\d.-]/g, ''))
        if (!Number.isFinite(value) || value <= 0) {
          errors.push(`第 ${index + 1} 行数值必须大于 0：${line}`)
          return
        }
        items.push({ name: cells[0], value })
      })
    return { items, errors }
  }, [text])

  const build = () => {
    const items = parsed.items
    if (items.length === 0) {
      setSvg('')
      return
    }
    const padding = 34
    const chartW = 900
    const chartH = 520
    const top = 74
    const width = padding * 2 + chartW
    const height = top + chartH + 56
    const outerGap = Number(gap)

    const rects = squarify(items, padding, top, chartW, chartH)
    const total = items.reduce((sum, item) => sum + item.value, 0)

    const parts: string[] = []
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="PingFang SC, Microsoft YaHei, sans-serif">`)
    parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`)
    parts.push(`<text x="${padding}" y="${padding + 14}" font-size="17" font-weight="700" fill="#0f172a">${escapeXml(title)}</text>`)
    parts.push(`<text x="${padding}" y="${padding + 38}" font-size="12" fill="#64748b">合计 ${total.toLocaleString('zh-CN')} · ${items.length} 项</text>`)

    rects.forEach((rect, index) => {
      const color = PALETTE[index % PALETTE.length]
      const x = rect.x + outerGap / 2
      const y = rect.y + outerGap / 2
      const w = Math.max(1, rect.w - outerGap)
      const h = Math.max(1, rect.h - outerGap)
      parts.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${color}"/>`)

      const share = ((rect.value / total) * 100).toFixed(1)
      const nameSize = Math.min(15, Math.max(10, w / Math.max(4, Array.from(rect.name).length) * 0.75))
      if (w > 46 && h > 28) {
        const maxChars = Math.max(2, Math.floor((w - 12) / nameSize))
        const name = Array.from(rect.name).length > maxChars ? `${Array.from(rect.name).slice(0, maxChars - 1).join('')}…` : rect.name
        const lines = h > 52 ? 2 : 1
        parts.push(`<text x="${(x + 8).toFixed(1)}" y="${(y + 8 + nameSize).toFixed(1)}" font-size="${nameSize.toFixed(1)}" font-weight="600" fill="#ffffff">${escapeXml(name)}</text>`)
        if (showValue === 'on' && lines === 2) {
          parts.push(`<text x="${(x + 8).toFixed(1)}" y="${(y + 10 + nameSize * 2).toFixed(1)}" font-size="10" fill="#ffffff" fill-opacity="0.85">${share}%</text>`)
        }
      }
    })

    parts.push(`<text x="${padding}" y="${height - 18}" font-size="11" fill="#94a3b8">面积 = 数值占比 · squarified 算法尽量保持矩形接近正方形</text>`)
    parts.push('</svg>')
    setSvg(parts.join(''))
  }

  return (
    <ToolLayout title="树状图生成器" description="一行一个分类和数值，矩形面积自动铺满，占比小到看不清的项也不会被忽略">
      <Panel title="数据" action={<span className="chip">{parsed.items.length} 项</span>}>
        <TextBox value={text} onChange={setText} rows={9} placeholder="会员订阅, 420000" />
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          每行「名称, 数值」，数值必须大于 0；项数建议 6–20 个
        </div>
        {parsed.errors.length > 0 && (
          <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>
            {parsed.errors.slice(0, 4).map((error) => <div key={error}>{error}</div>)}
          </div>
        )}
      </Panel>

      <Panel title="样式">
        <div className="grid2">
          <Field label="图表标题">
            <Input value={title} onChange={setTitle} placeholder="收入构成" />
          </Field>
          <Field label="显示占比">
            <Select
              value={showValue}
              onChange={setShowValue}
              options={[
                { value: 'on', label: '矩形够高时显示百分比' },
                { value: 'off', label: '只显示名称' },
              ]}
            />
          </Field>
          <Field label="块间距">
            <Select
              value={gap}
              onChange={setGap}
              options={[
                { value: '0', label: '无缝 0' },
                { value: '3', label: '标准 3px' },
                { value: '7', label: '留白 7px' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={build} disabled={parsed.items.length === 0}>生成树状图</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgFile(svg, 'treemap.svg')} disabled={!svg}>下载 SVG</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgPng(svg, 'treemap.png', 2)} disabled={!svg}>下载 PNG（2x）</Button>
        </div>
      </Panel>

      <Panel title="预览">
        {svg ? (
          <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)', padding: 8 }}>
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="树状图预览" style={{ display: 'block', maxWidth: '100%' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>填好数据后点「生成树状图」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>采用 squarified 布局，优先保证每块接近正方形，比简单切条好读很多。</li>
          <li>数值大的排在前、面积也大，天然形成「重要程度」的视觉层级。</li>
          <li>极小占比的块可能只显示颜色不显示文字，鼠标位置可以对照数据确认。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
