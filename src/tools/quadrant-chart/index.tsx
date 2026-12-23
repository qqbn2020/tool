import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select, TextBox } from '../../shared/components/Controls'
import { downloadSvgFile, downloadSvgPng, escapeXml } from '../../shared/lib/svg-export'

interface Point {
  name: string
  x: number
  y: number
}

const SAMPLE = [
  '客户增长, 82, 74',
  '订单转化, 63, 88',
  '客单价提升, 78, 41',
  '履约时效, 34, 66',
  '售后成本, 28, 22',
  '新渠道拓展, 55, 32',
].join('\n')

const QUADRANT_COLORS = ['#2563eb', '#f59e0b', '#94a3b8', '#0d9488']

export default function QuadrantChartTool() {
  const [text, setText] = useState(SAMPLE)
  const [title, setTitle] = useState('需求优先级矩阵')
  const [xLabel, setXLabel] = useState('影响程度 →')
  const [yLabel, setYLabel] = useState('↑ 紧急程度')
  const [labels, setLabels] = useState('优先做, 计划做, 不值得做, 顺手做')
  const [showLine, setShowLine] = useState('mid')
  const [svg, setSvg] = useState('')

  const parsed = useMemo(() => {
    const points: Point[] = []
    const errors: string[] = []
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line, index) => {
        const cells = line.split(/[,，\t|]+/).map((cell) => cell.trim())
        if (cells.length < 3) {
          errors.push(`第 ${index + 1} 行需要「名称, x, y」：${line}`)
          return
        }
        const x = Number(cells[1].replace(/[^\d.-]/g, ''))
        const y = Number(cells[2].replace(/[^\d.-]/g, ''))
        if (!Number.isFinite(x) || !Number.isFinite(y)) {
          errors.push(`第 ${index + 1} 行坐标无效：${line}`)
          return
        }
        points.push({ name: cells[0], x, y })
      })
    return { points, errors }
  }, [text])

  const build = () => {
    const points = parsed.points
    if (points.length === 0) {
      setSvg('')
      return
    }
    const padding = 30
    const axis = 62
    const plotW = 700
    const plotH = 500
    const width = padding * 2 + axis + plotW + 20
    const height = padding * 2 + 46 + plotH + 46

    const xs = points.map((point) => point.x)
    const ys = points.map((point) => point.y)
    let xMin = Math.min(...xs)
    let xMax = Math.max(...xs)
    let yMin = Math.min(...ys)
    let yMax = Math.max(...ys)
    const padX = Math.max((xMax - xMin) * 0.18, 1)
    const padY = Math.max((yMax - yMin) * 0.18, 1)
    xMin -= padX
    xMax += padX
    yMin -= padY
    yMax += padY
    if (showLine === 'zero') {
      xMin = Math.min(xMin, 0)
      xMax = Math.max(xMax, 0)
      yMin = Math.min(yMin, 0)
      yMax = Math.max(yMax, 0)
    }

    const splitX = showLine === 'zero' ? 0 : (xMin + xMax) / 2
    const splitY = showLine === 'zero' ? 0 : (yMin + yMax) / 2

    const left = padding + axis
    const top = padding + 46
    const px = (value: number) => left + ((value - xMin) / (xMax - xMin || 1)) * plotW
    const py = (value: number) => top + plotH - ((value - yMin) / (yMax - yMin || 1)) * plotH

    const names = labels.split(/[,，、]+/).map((item) => item.trim())
    const quadLabels = [names[0] ?? '象限一', names[1] ?? '象限二', names[2] ?? '象限三', names[3] ?? '象限四']

    const parts: string[] = []
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="PingFang SC, Microsoft YaHei, sans-serif">`)
    parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`)
    parts.push(`<text x="${padding}" y="${padding + 12}" font-size="17" font-weight="700" fill="#0f172a">${escapeXml(title)}</text>`)

    const sx = px(splitX)
    const sy = py(splitY)

    // 象限底色
    const fills = ['#eff6ff', '#fffbeb', '#f8fafc', '#f0fdfa']
    const rects: Array<[number, number, number, number, string]> = [
      [sx, top, left + plotW - sx, sy - top, fills[0]],
      [left, top, sx - left, sy - top, fills[1]],
      [left, sy, sx - left, top + plotH - sy, fills[2]],
      [sx, sy, left + plotW - sx, top + plotH - sy, fills[3]],
    ]
    rects.forEach(([x, y, w, h, color]) => {
      if (w > 0 && h > 0) parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`)
    })

    // 边框与分割线
    parts.push(`<rect x="${left}" y="${top}" width="${plotW}" height="${plotH}" fill="none" stroke="#e2e8f0" stroke-width="1.5"/>`)
    parts.push(`<line x1="${sx}" y1="${top}" x2="${sx}" y2="${top + plotH}" stroke="#cbd5e1" stroke-width="1.4" stroke-dasharray="6 4"/>`)
    parts.push(`<line x1="${left}" y1="${sy}" x2="${left + plotW}" y2="${sy}" stroke="#cbd5e1" stroke-width="1.4" stroke-dasharray="6 4"/>`)

    // 象限标签
    const tag = (x: number, y: number, text: string, anchor: string, color: string) => {
      parts.push(`<text x="${x}" y="${y}" font-size="13" font-weight="600" fill="${color}" text-anchor="${anchor}" opacity="0.75">${escapeXml(text)}</text>`)
    }
    tag(left + plotW - 12, top + 22, quadLabels[0], 'end', QUADRANT_COLORS[0])
    tag(left + 12, top + 22, quadLabels[1], 'start', QUADRANT_COLORS[1])
    tag(left + 12, top + plotH - 14, quadLabels[2], 'start', QUADRANT_COLORS[2])
    tag(left + plotW - 12, top + plotH - 14, quadLabels[3], 'end', QUADRANT_COLORS[3])

    // 轴名
    parts.push(`<text x="${left + plotW / 2}" y="${top + plotH + 34}" font-size="13" fill="#475569" text-anchor="middle">${escapeXml(xLabel)}</text>`)
    parts.push(`<text x="${padding + 16}" y="${top + plotH / 2}" font-size="13" fill="#475569" text-anchor="middle" transform="rotate(-90 ${padding + 16} ${top + plotH / 2})">${escapeXml(yLabel)}</text>`)

    // 数据点
    points.forEach((point) => {
      const x = px(point.x)
      const y = py(point.y)
      // 象限编号：0 左下 / 1 右下 / 2 左上 / 3 右上，映射到标签顺序（右上、左上、左下、右下）
      const cell = (point.x >= splitX ? 1 : 0) + (point.y >= splitY ? 2 : 0)
      const color = QUADRANT_COLORS[[2, 3, 1, 0][cell]]
      parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="${color}" fill-opacity="0.82"/>`)
      parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="none" stroke="${color}" stroke-opacity="0.25" stroke-width="2"/>`)
      const anchor = x > left + plotW - 100 ? 'end' : 'start'
      const dx = anchor === 'end' ? -14 : 14
      parts.push(`<text x="${(x + dx).toFixed(1)}" y="${(y + 4).toFixed(1)}" font-size="12" fill="#0f172a" text-anchor="${anchor}">${escapeXml(point.name)}</text>`)
    })

    parts.push('</svg>')
    setSvg(parts.join(''))
  }

  return (
    <ToolLayout title="四象限图生成器" description="一行一个对象带两个评分，自动落点分象限，优先级讨论直接拿图说话">
      <Panel title="数据" action={<span className="chip">{parsed.points.length} 个点</span>}>
        <TextBox value={text} onChange={setText} rows={9} placeholder="客户增长, 82, 74" />
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          每行「名称, 横轴值, 纵轴值」；坐标范围按数据自动缩放到合适区间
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
            <Input value={title} onChange={setTitle} placeholder="需求优先级矩阵" />
          </Field>
          <Field label="分割线位置">
            <Select
              value={showLine}
              onChange={setShowLine}
              options={[
                { value: 'mid', label: '数据中心（推荐）' },
                { value: 'zero', label: '零轴（正负对比）' },
              ]}
            />
          </Field>
          <Field label="横轴名称">
            <Input value={xLabel} onChange={setXLabel} placeholder="影响程度 →" />
          </Field>
          <Field label="纵轴名称">
            <Input value={yLabel} onChange={setYLabel} placeholder="↑ 紧急程度" />
          </Field>
          <Field label="象限标签" hint="按 右上、左上、左下、右下 的顺序，逗号分隔">
            <Input value={labels} onChange={setLabels} placeholder="优先做, 计划做, 不值得做, 顺手做" />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={build} disabled={parsed.points.length === 0}>生成四象限图</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgFile(svg, 'quadrant.svg')} disabled={!svg}>下载 SVG</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgPng(svg, 'quadrant.png', 2)} disabled={!svg}>下载 PNG（2x）</Button>
        </div>
      </Panel>

      <Panel title="预览">
        {svg ? (
          <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)', padding: 8 }}>
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="四象限图预览" style={{ display: 'block', maxWidth: '100%' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>填好数据后点「生成四象限图」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>分割线选「数据中心」时按最小值和最大值的中点切分，各象限点分布更均衡。</li>
          <li>选「零轴」时要求数据本身有正负，适合增长/下滑这类对比。</li>
          <li>点会按所在象限自动着色，象限底色也同步跟着语义走。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
