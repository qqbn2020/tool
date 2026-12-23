import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select, TextBox } from '../../shared/components/Controls'
import { downloadSvgFile, downloadSvgPng, escapeXml } from '../../shared/lib/svg-export'

interface Node {
  name: string
  depth: number
  value: number
  color: string
  start: number
  end: number
  children: Node[]
}

const TOP_COLORS = ['#f59e0b', '#2563eb', '#16a34a', '#db2777', '#0891b2', '#7c3aed', '#dc2626', '#65a30d']

const SAMPLE = [
  '收入/订阅/个人版, 320000',
  '收入/订阅/团队版, 210000',
  '收入/广告/信息流, 150000',
  '收入/广告/品牌合作, 90000',
  '收入/服务/定制开发, 120000',
  '收入/服务/运维托管, 60000',
].join('\n')

const mixWhite = (hex: string, ratio: number) => {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const num = parseInt(full, 16)
  const blend = (channel: number) => Math.round(channel + (255 - channel) * ratio)
  return `#${[blend((num >> 16) & 255), blend((num >> 8) & 255), blend(num & 255)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`
}

const polar = (cx: number, cy: number, r: number, angle: number) =>
  [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r] as const

const arcPath = (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) => {
  // 整圈（只有一个大类）时拆成两段圆弧，否则起终点重合会画不出来
  if (a1 - a0 >= Math.PI * 2 - 0.001) {
    const half = a0 + Math.PI
    return `${arcPath(cx, cy, r0, r1, a0, half)}${arcPath(cx, cy, r0, r1, half, a0 + Math.PI * 2 - 0.001)}`
  }
  const large = a1 - a0 > Math.PI ? 1 : 0
  const [x0, y0] = polar(cx, cy, r1, a0)
  const [x1, y1] = polar(cx, cy, r1, a1)
  const [x2, y2] = polar(cx, cy, r0, a1)
  const [x3, y3] = polar(cx, cy, r0, a0)
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r1} ${r1} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}A${r0} ${r0} 0 ${large} 0 ${x3.toFixed(1)} ${y3.toFixed(1)}Z`
}

export default function SunburstChartTool() {
  const [text, setText] = useState(SAMPLE)
  const [title, setTitle] = useState('收入结构')
  const [showPercent, setShowPercent] = useState('on')
  const [labels, setLabels] = useState('all')
  const [svg, setSvg] = useState('')

  const parsed = useMemo(() => {
    const errors: string[] = []
    const rows: Array<{ path: string[]; value: number }> = []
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
        const path = cells[0].split(/\s*[/>]\s*/).filter(Boolean)
        if (path.length === 0) {
          errors.push(`第 ${index + 1} 行路径为空`)
          return
        }
        rows.push({ path, value })
      })
    return { rows, errors }
  }, [text])

  const build = () => {
    const rows = parsed.rows
    if (rows.length === 0) {
      setSvg('')
      return
    }
    const root: Node = { name: '合计', depth: -1, value: 0, color: '#0f172a', start: 0, end: Math.PI * 2, children: [] }

    rows.forEach((row) => {
      let cursor = root
      row.path.forEach((segment, depth) => {
        let child = cursor.children.find((item) => item.name === segment)
        if (!child) {
          child = {
            name: segment,
            depth,
            value: 0,
            color: depth === 0 ? TOP_COLORS[cursor.children.length % TOP_COLORS.length] : mixWhite(cursor.color, 0.18),
            start: 0,
            end: 0,
            children: [],
          }
          cursor.children.push(child)
        }
        cursor = child
      })
      cursor.value += row.value
    })

    const sum = (node: Node): number => {
      if (node.children.length === 0) return node.value
      node.value = node.children.reduce((total, child) => total + sum(child), 0)
      return node.value
    }
    const total = sum(root)
    const maxDepth = (() => {
      let depth = 0
      const walk = (node: Node) => {
        depth = Math.max(depth, node.depth)
        node.children.forEach(walk)
      }
      walk(root)
      return depth + 1
    })()

    const cx = 430
    const cy = 400
    const innerR = 78
    const outerR = 320
    const thickness = (outerR - innerR) / Math.max(1, maxDepth)
    const width = 860
    const height = 700

    const assign = (node: Node, start: number, end: number) => {
      node.start = start
      node.end = end
      const span = end - start
      let cursor = start
      node.children.forEach((child) => {
        const childSpan = span * (child.value / Math.max(1, node.value))
        assign(child, cursor, cursor + childSpan)
        cursor += childSpan
      })
    }
    assign(root, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2)

    const parts: string[] = []
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="PingFang SC, Microsoft YaHei, sans-serif">`)
    parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`)
    parts.push(`<text x="34" y="42" font-size="17" font-weight="700" fill="#0f172a">${escapeXml(title)}</text>`)

    const render = (node: Node) => {
      if (node.depth >= 0) {
        const r0 = innerR + node.depth * thickness
        const r1 = r0 + thickness - 2
        const color = node.depth === 0 ? node.color : mixWhite(node.color, Math.min(0.55, node.depth * 0.16))
        parts.push(`<path d="${arcPath(cx, cy, r0, r1, node.start, node.end)}" fill="${color}" stroke="#ffffff" stroke-width="1.4"/>`)

        const span = node.end - node.start
        const mid = (node.start + node.end) / 2
        const shouldLabel = labels === 'all' ? span > 0.16 : node.depth === 0 && span > 0.12
        if (shouldLabel) {
          const radius = (r0 + r1) / 2
          const [lx, ly] = polar(cx, cy, radius, mid)
          const percent = ((node.value / total) * 100).toFixed(1)
          const textValue = showPercent === 'on' ? `${node.name} ${percent}%` : node.name
          const rotate = ((mid * 180) / Math.PI + 360) % 360
          const flip = rotate > 90 && rotate < 270
          const angle = flip ? rotate + 180 : rotate
          const anchor = flip ? 'end' : 'start'
          parts.push(
            `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" font-size="${node.depth === 0 ? 12 : 11}" fill="#ffffff" text-anchor="${node.depth === 0 && span > 0.9 ? 'middle' : anchor}" transform="rotate(${angle.toFixed(1)} ${lx.toFixed(1)} ${ly.toFixed(1)})" dominant-baseline="middle">${escapeXml(textValue)}</text>`,
          )
        }
      }
      node.children.forEach(render)
    }
    render(root)

    // 中心信息
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${innerR - 6}" fill="#f8fafc"/>`)
    parts.push(`<text x="${cx}" y="${cy - 6}" font-size="13" fill="#64748b" text-anchor="middle">合计</text>`)
    parts.push(`<text x="${cx}" y="${cy + 20}" font-size="18" font-weight="700" fill="#0f172a" text-anchor="middle">${total.toLocaleString('zh-CN')}</text>`)

    // 图例
    let legendX = 34
    root.children.forEach((child) => {
      parts.push(`<rect x="${legendX}" y="${height - 40}" width="11" height="11" rx="2" fill="${child.color}"/>`)
      parts.push(`<text x="${legendX + 16}" y="${height - 31}" font-size="11" fill="#475569">${escapeXml(child.name)}</text>`)
      legendX += 24 + child.name.length * 12
    })

    parts.push(`<text x="${width - 34}" y="${height - 31}" font-size="11" fill="#94a3b8" text-anchor="end">${maxDepth} 层 · ${rows.length} 条明细</text>`)
    parts.push('</svg>')
    setSvg(parts.join(''))
  }

  return (
    <ToolLayout title="旭日图生成器" description="用斜杠表示层级，自动算出每层占比并按角度分配环形扇区">
      <Panel title="层级数据" action={<span className="chip">{parsed.rows.length} 条</span>}>
        <TextBox value={text} onChange={setText} rows={9} placeholder="收入/订阅/个人版, 320000" />
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          每行「路径, 数值」，路径用 / 或 &gt; 分隔层级；同一前缀会自动合并成父节点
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
            <Input value={title} onChange={setTitle} placeholder="收入结构" />
          </Field>
          <Field label="百分比">
            <Select
              value={showPercent}
              onChange={setShowPercent}
              options={[
                { value: 'on', label: '标签带占比' },
                { value: 'off', label: '只显示名称' },
              ]}
            />
          </Field>
          <Field label="标签范围">
            <Select
              value={labels}
              onChange={setLabels}
              options={[
                { value: 'all', label: '每层都标注（扇区够宽）' },
                { value: 'top', label: '只标最内层' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={build} disabled={parsed.rows.length === 0}>生成旭日图</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgFile(svg, 'sunburst.svg')} disabled={!svg}>下载 SVG</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgPng(svg, 'sunburst.png', 2)} disabled={!svg}>下载 PNG（2x）</Button>
        </div>
      </Panel>

      <Panel title="预览">
        {svg ? (
          <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)', padding: 8 }}>
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="旭日图预览" style={{ display: 'block', maxWidth: '100%' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>填好数据后点「生成旭日图」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>内圈是大类，往外逐层展开子项，扇区角度就是该节点占总量的比例。</li>
          <li>同类目共用一种色系，越深越浅，层级关系一眼能看出。</li>
          <li>层级建议不超过 3 层，再深扇区会窄到看不清标签。</li>
          <li>标签会沿半径方向旋转，左半圈的自动翻转保持正向可读。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
