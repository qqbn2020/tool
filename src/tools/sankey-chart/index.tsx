import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select, TextBox } from '../../shared/components/Controls'
import { downloadSvgFile, downloadSvgPng } from '../../shared/lib/svg-export'

interface Link {
  source: string
  target: string
  value: number
}

interface NodeBox {
  name: string
  layer: number
  value: number
  y: number
  height: number
  color: string
  outCursor: number
  inCursor: number
}

const PALETTE = ['#2563eb', '#0ea5e9', '#14b8a6', '#22c55e', '#eab308', '#f97316', '#ef4444', '#a855f7', '#64748b']

const SAMPLE = [
  '首页访问 > 商品详情 > 5200',
  '首页访问 > 搜索 > 3100',
  '商品详情 > 加入购物车 > 1800',
  '搜索 > 加入购物车 > 900',
  '加入购物车 > 下单 > 1600',
  '加入购物车 > 流失 > 1100',
  '下单 > 支付成功 > 1450',
  '下单 > 支付失败 > 150',
].join('\n')

const ENTITIES: Record<string, string> = {
  '<': '&lt;',
  '>': '&gt;',
  '&': '&amp;',
  '"': '&quot;',
  "'": '&#39;',
}

const escapeXml = (text: string) => text.replace(/[<>&"']/g, (char) => ENTITIES[char] ?? char)

export default function SankeyChartTool() {
  const [text, setText] = useState(SAMPLE)
  const [title, setTitle] = useState('流量转化路径')
  const [nodeWidth, setNodeWidth] = useState(18)
  const [curveness, setCurveness] = useState('0.45')
  const [showValue, setShowValue] = useState('on')
  const [svg, setSvg] = useState('')

  const parsed = useMemo(() => {
    const links: Link[] = []
    const errors: string[] = []
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line, index) => {
        const cells = line.split(/\s*(?:>|->|→|=>|,|，|\t)\s*/).filter(Boolean)
        if (cells.length < 3) {
          errors.push(`第 ${index + 1} 行缺少字段：${line}`)
          return
        }
        const value = Number(cells[2].replace(/[^\d.-]/g, ''))
        if (!Number.isFinite(value) || value <= 0) {
          errors.push(`第 ${index + 1} 行数值无效：${cells[2]}`)
          return
        }
        links.push({ source: cells[0], target: cells[1], value })
      })
    return { links, errors }
  }, [text])

  const build = () => {
    const links = parsed.links
    if (links.length === 0) {
      setSvg('')
      return
    }

    const names: string[] = []
    const push = (name: string) => {
      if (!names.includes(name)) names.push(name)
    }
    links.forEach((link) => {
      push(link.source)
      push(link.target)
    })

    // 分层：没有入边的节点在第 0 层，其余取所有前驱 +1 的最大值
    const layer = new Map<string, number>()
    names.forEach((name) => layer.set(name, 0))
    for (let round = 0; round < 50; round++) {
      let changed = false
      links.forEach((link) => {
        const next = (layer.get(link.source) ?? 0) + 1
        if (next > (layer.get(link.target) ?? 0)) {
          layer.set(link.target, next)
          changed = true
        }
      })
      if (!changed) break
    }
    // 压缩空层
    const used = Array.from(new Set(names.map((name) => layer.get(name) ?? 0))).sort((a, b) => a - b)
    const remap = new Map(used.map((value, index) => [value, index]))
    names.forEach((name) => layer.set(name, remap.get(layer.get(name) ?? 0) ?? 0))

    const layerCount = Math.max(...names.map((name) => layer.get(name) ?? 0)) + 1
    const nodeValue = (name: string) => {
      const out = links.filter((link) => link.source === name).reduce((sum, link) => sum + link.value, 0)
      const inc = links.filter((link) => link.target === name).reduce((sum, link) => sum + link.value, 0)
      return Math.max(out, inc)
    }

    const padding = 26
    const top = 66
    const chartHeight = 500
    const chartWidth = 900
    const gap = 24
    const layerGap = chartWidth / Math.max(1, layerCount - 1)

    const boxes = new Map<string, NodeBox>()
    names.forEach((name, index) => {
      boxes.set(name, {
        name,
        layer: layer.get(name) ?? 0,
        value: nodeValue(name),
        y: 0,
        height: 0,
        color: PALETTE[index % PALETTE.length],
        outCursor: 0,
        inCursor: 0,
      })
    })

    const layerNodes: string[][] = []
    for (let i = 0; i < layerCount; i++) {
      layerNodes.push(names.filter((name) => (layer.get(name) ?? 0) === i))
    }
    // 比例尺：取最拥挤的那层，保证整图放得下
    const maxTotal = Math.max(
      ...layerNodes.map((list) => list.reduce((sum, name) => sum + nodeValue(name), 0)),
      1,
    )
    const maxCount = Math.max(...layerNodes.map((list) => list.length), 1)
    const scale = Math.max(0.02, (chartHeight - gap * (maxCount - 1)) / maxTotal)

    const height = top + chartHeight + padding + 24
    const width = chartWidth + padding * 2

    layerNodes.forEach((list) => {
      const totalHeight = list.reduce((sum, name) => sum + nodeValue(name) * scale, 0) + gap * Math.max(0, list.length - 1)
      let cursor = top + (chartHeight - totalHeight) / 2
      list.forEach((name) => {
        const box = boxes.get(name) as NodeBox
        box.height = Math.max(4, nodeValue(name) * scale)
        box.y = cursor
        cursor += box.height + gap
      })
    })

    const xOf = (layerIndex: number) => padding + layerIndex * layerGap
    const curve = Number(curveness) || 0.45

    const parts: string[] = []
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="PingFang SC, Microsoft YaHei, sans-serif">`)
    parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`)
    parts.push(`<text x="${padding}" y="${padding + 14}" font-size="17" font-weight="700" fill="#0f172a">${escapeXml(title)}</text>`)

    // 先画连线，压在节点下面
    links.forEach((link) => {
      const source = boxes.get(link.source) as NodeBox
      const target = boxes.get(link.target) as NodeBox
      const thickness = Math.max(1, link.value * scale)
      const y0 = source.y + source.outCursor
      const y1 = target.y + target.inCursor
      source.outCursor += thickness
      target.inCursor += thickness
      const x0 = xOf(source.layer) + nodeWidth
      const x1 = xOf(target.layer)
      const cx = Math.max(12, (x1 - x0) * curve)
      const path =
        `M${x0} ${y0}C${x0 + cx} ${y0} ${x1 - cx} ${y1} ${x1} ${y1}` +
        `L${x1} ${y1 + thickness}C${x1 - cx} ${y1 + thickness} ${x0 + cx} ${y0 + thickness} ${x0} ${y0 + thickness}Z`
      parts.push(`<path d="${path}" fill="${source.color}" fill-opacity="0.24" stroke="${source.color}" stroke-opacity="0.3" stroke-width="0.5"/>`)
      if (showValue === 'on' && thickness > 9) {
        parts.push(`<text x="${(x0 + x1) / 2}" y="${(y0 + y1) / 2 + thickness / 2 + 4}" font-size="10" fill="#475569" text-anchor="middle">${link.value}</text>`)
      }
    })

    // 再画节点和标签
    names.forEach((name) => {
      const box = boxes.get(name) as NodeBox
      const x = xOf(box.layer)
      parts.push(`<rect x="${x}" y="${box.y}" width="${nodeWidth}" height="${Math.max(4, box.height)}" rx="3" fill="${box.color}"/>`)
      const isLast = box.layer === layerCount - 1
      const labelX = isLast ? x - 6 : x + nodeWidth + 6
      const anchor = isLast ? 'end' : 'start'
      parts.push(`<text x="${labelX}" y="${box.y + box.height / 2 + 2}" font-size="12" fill="#0f172a" text-anchor="${anchor}">${escapeXml(name)}</text>`)
      parts.push(`<text x="${labelX}" y="${box.y + box.height / 2 + 16}" font-size="10" fill="#94a3b8" text-anchor="${anchor}">${Math.round(box.value)}</text>`)
    })

    parts.push('</svg>')
    setSvg(parts.join(''))
  }

  return (
    <ToolLayout title="桑基图生成器" description="一行一条流转关系，自动分层布局并画出流量带，看清每一步流失在哪">
      <Panel title="数据" action={<span className="chip">{parsed.links.length} 条流转</span>}>
        <TextBox value={text} onChange={setText} rows={9} placeholder="源 > 目标 > 数值" />
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          每行格式：源节点 &gt; 目标节点 &gt; 数值（&gt; 也可以写成 → 或逗号）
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
            <Input value={title} onChange={setTitle} placeholder="流量转化路径" />
          </Field>
          <Field label="节点宽度">
            <Select
              value={String(nodeWidth)}
              onChange={(value) => setNodeWidth(Number(value))}
              options={[
                { value: '12', label: '细 12px' },
                { value: '18', label: '标准 18px' },
                { value: '26', label: '粗 26px' },
              ]}
            />
          </Field>
          <Field label="连线弯曲度">
            <Select
              value={curveness}
              onChange={setCurveness}
              options={[
                { value: '0.25', label: '平缓' },
                { value: '0.45', label: '标准' },
                { value: '0.62', label: '夸张' },
              ]}
            />
          </Field>
          <Field label="流量数值标签">
            <Select
              value={showValue}
              onChange={setShowValue}
              options={[
                { value: 'on', label: '带宽足够时显示' },
                { value: 'off', label: '不显示' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={build} disabled={parsed.links.length === 0}>生成桑基图</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgFile(svg, 'sankey.svg')} disabled={!svg}>下载 SVG</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgPng(svg, 'sankey.png', 2)} disabled={!svg}>下载 PNG（2x）</Button>
        </div>
      </Panel>

      <Panel title="预览">
        {svg ? (
          <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)', padding: 8 }}>
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="桑基图预览" style={{ display: 'block', maxWidth: '100%' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>填好数据后点「生成桑基图」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>节点层级按最长路径推导：没有入边的自动排最左，层数越深越靠右。</li>
          <li>节点高度取流入总量与流出总量的较大值，中途分流也能对齐。</li>
          <li>同一节点的多条出边会依次排布，不会互相压盖。</li>
          <li>数据里有环（A→B→A）时层级会被压平，建议先去环再画。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
