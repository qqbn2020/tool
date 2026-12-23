import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select, TextBox } from '../../shared/components/Controls'
import { downloadSvgFile, downloadSvgPng } from '../../shared/lib/svg-export'

interface OrgNode {
  name: string
  title: string
  depth: number
  children: OrgNode[]
  x: number
  y: number
}

const SAMPLE = [
  '总经理 | 张伟',
  '  技术部 | 李强',
  '    前端组 | 王芳',
  '    后端组 | 陈晨',
  '  市场部 | 刘洋',
  '    品牌组 | 赵敏',
  '    渠道组 | 孙鹏',
  '  财务部 | 周静',
].join('\n')

const ENTITIES: Record<string, string> = {
  '<': '&lt;',
  '>': '&gt;',
  '&': '&amp;',
  '"': '&quot;',
  "'": '&#39;',
}

const escapeXml = (text: string) => text.replace(/[<>&"']/g, (char) => ENTITIES[char] ?? char)

const LEVEL_COLORS = ['#4c1d95', '#6d28d9', '#7c3aed', '#8b5cf6', '#a78bfa', '#c4b5fd']

export default function OrgChartTool() {
  const [text, setText] = useState(SAMPLE)
  const [title, setTitle] = useState('组织架构')
  const [nodeWidth, setNodeWidth] = useState(176)
  const [showTitle, setShowTitle] = useState('on')
  const [theme, setTheme] = useState('light')
  const [svg, setSvg] = useState('')

  const parsed = useMemo(() => {
    const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0)
    const roots: OrgNode[] = []
    const stack: OrgNode[] = []
    const errors: string[] = []

    lines.forEach((rawLine, index) => {
      const expanded = rawLine.replace(/\t/g, '    ')
      const content = expanded.trim().replace(/^[-*·+]\s*/, '')
      if (!content) return
      const indent = expanded.length - expanded.trimStart().length
      const depth = Math.floor(indent / 2)
      const cells = content.split(/\s*[|｜]\s*/)
      const node: OrgNode = {
        name: cells[0].trim(),
        title: (cells[1] ?? '').trim(),
        depth,
        children: [],
        x: 0,
        y: 0,
      }
      if (!node.name) {
        errors.push(`第 ${index + 1} 行没有名称`)
        return
      }
      if (depth === 0 || stack.length === 0) {
        node.depth = 0
        roots.push(node)
        stack.length = 0
        stack.push(node)
        return
      }
      const parentDepth = Math.min(depth - 1, stack.length - 1)
      const parent = stack[parentDepth]
      node.depth = parent.depth + 1
      parent.children.push(node)
      stack.length = parentDepth + 1
      stack.push(node)
    })

    return { roots, errors }
  }, [text])

  const build = () => {
    const roots = parsed.roots
    if (roots.length === 0) {
      setSvg('')
      return
    }

    const nodeH = showTitle === 'on' ? 58 : 44
    const hGap = 26
    const vGap = 60
    const padding = 30
    const top = 68

    let cursor = padding
    let maxDepth = 0

    const place = (node: OrgNode) => {
      maxDepth = Math.max(maxDepth, node.depth)
      if (node.children.length === 0) {
        node.x = cursor
        cursor += nodeWidth + hGap
        return
      }
      node.children.forEach(place)
      const first = node.children[0].x
      const last = node.children[node.children.length - 1].x
      node.x = (first + last) / 2
    }
    roots.forEach((root, index) => {
      place(root)
      if (index < roots.length - 1) cursor += hGap
    })

    const width = Math.max(cursor + padding - hGap, 480)
    const height = top + (maxDepth + 1) * nodeH + maxDepth * vGap + padding + 10

    const dark = theme === 'dark'
    const bg = dark ? '#0b1220' : '#ffffff'
    const cardBg = dark ? '#16213a' : '#ffffff'
    const border = dark ? '#2a3a5c' : '#dbe4f0'
    const textColor = dark ? '#e6edf7' : '#0f172a'
    const muted = dark ? '#93a4c0' : '#64748b'
    const lineColor = dark ? '#3b4d70' : '#c3d0e2'

    const parts: string[] = []
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="PingFang SC, Microsoft YaHei, sans-serif">`)
    parts.push(`<rect width="${width}" height="${height}" fill="${bg}"/>`)
    parts.push(`<text x="${padding}" y="${padding + 14}" font-size="17" font-weight="700" fill="${textColor}">${escapeXml(title)}</text>`)

    const yOf = (depth: number) => top + depth * (nodeH + vGap)

    const drawLines = (node: OrgNode) => {
      if (node.children.length === 0) return
      const parentX = node.x + nodeWidth / 2
      const parentY = yOf(node.depth) + nodeH
      const midY = parentY + vGap / 2
      parts.push(`<path d="M${parentX} ${parentY}V${midY}" stroke="${lineColor}" stroke-width="1.5" fill="none"/>`)
      node.children.forEach((child) => {
        const childX = child.x + nodeWidth / 2
        const childY = yOf(child.depth)
        parts.push(`<path d="M${childX} ${midY}H${childX}V${childY}" stroke="${lineColor}" stroke-width="1.5" fill="none"/>`)
        drawLines(child)
      })
      const firstX = node.children[0].x + nodeWidth / 2
      const lastX = node.children[node.children.length - 1].x + nodeWidth / 2
      if (lastX > firstX) {
        parts.push(`<path d="M${firstX} ${midY}H${lastX}" stroke="${lineColor}" stroke-width="1.5" fill="none"/>`)
      }
    }

    const drawNodes = (node: OrgNode) => {
      const x = node.x
      const y = yOf(node.depth)
      const accent = LEVEL_COLORS[Math.min(node.depth, LEVEL_COLORS.length - 1)]
      parts.push(`<rect x="${x}" y="${y}" width="${nodeWidth}" height="${nodeH}" rx="8" fill="${cardBg}" stroke="${border}" stroke-width="1"/>`)
      parts.push(`<rect x="${x}" y="${y}" width="4" height="${nodeH}" rx="2" fill="${accent}"/>`)
      const centerY = showTitle === 'on' ? y + nodeH / 2 - 6 : y + nodeH / 2 + 4
      const label = node.name
      const maxChars = Math.floor((nodeWidth - 26) / 13)
      const shown = label.length > maxChars ? `${label.slice(0, maxChars - 1)}…` : label
      parts.push(`<text x="${x + 16}" y="${centerY}" font-size="13" font-weight="600" fill="${textColor}">${escapeXml(shown)}</text>`)
      if (showTitle === 'on' && node.title) {
        parts.push(`<text x="${x + 16}" y="${centerY + 19}" font-size="11" fill="${muted}">${escapeXml(node.title)}</text>`)
      }
      node.children.forEach(drawNodes)
    }

    roots.forEach((root) => {
      drawLines(root)
    })
    roots.forEach((root) => drawNodes(root))

    parts.push('</svg>')
    setSvg(parts.join(''))
  }

  const stats = useMemo(() => {
    let count = 0
    let depth = 0
    const walk = (node: OrgNode) => {
      count += 1
      depth = Math.max(depth, node.depth)
      node.children.forEach(walk)
    }
    parsed.roots.forEach(walk)
    return { count, depth: depth + 1 }
  }, [parsed])

  return (
    <ToolLayout title="组织架构图生成器" description="用缩进表示上下级，两空格一层，自动排版成标准化架构图">
      <Panel title="层级数据" action={<span className="chip">{stats.count} 个节点 · {stats.depth} 层</span>}>
        <TextBox value={text} onChange={setText} rows={10} placeholder="总经理 | 张伟" />
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          每行「名称 | 职位」，用两个空格或一个 Tab 缩进表示下一级；有多个顶层节点时会并排显示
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
            <Input value={title} onChange={setTitle} placeholder="组织架构" />
          </Field>
          <Field label="节点宽度">
            <Select
              value={String(nodeWidth)}
              onChange={(value) => setNodeWidth(Number(value))}
              options={[
                { value: '140', label: '窄 140px（层级多）' },
                { value: '176', label: '标准 176px' },
                { value: '220', label: '宽 220px（长名称）' },
              ]}
            />
          </Field>
          <Field label="职位行">
            <Select
              value={showTitle}
              onChange={setShowTitle}
              options={[
                { value: 'on', label: '显示职位' },
                { value: 'off', label: '只显示名称' },
              ]}
            />
          </Field>
          <Field label="主题">
            <Select
              value={theme}
              onChange={setTheme}
              options={[
                { value: 'light', label: '浅色' },
                { value: 'dark', label: '深色' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={build} disabled={stats.count === 0}>生成架构图</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgFile(svg, 'org-chart.svg')} disabled={!svg}>下载 SVG</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgPng(svg, 'org-chart.png', 2, theme === 'dark' ? '#0b1220' : '#ffffff')} disabled={!svg}>
            下载 PNG（2x）
          </Button>
        </div>
      </Panel>

      <Panel title="预览">
        {svg ? (
          <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)', padding: 8 }}>
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="组织架构图预览" style={{ display: 'block', maxWidth: '100%' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>填好层级后点「生成架构图」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>缩进量不严格也能用：多缩进几级会自动收敛到最近的父节点。</li>
          <li>叶子节点从左到右依次排开，父节点自动居中在子节点上方。</li>
          <li>名称过长会截断加省略号，换成更宽的节点可以显示更多。</li>
          <li>连线上级下级的折线是正交走线，导出后可直接放进 PPT。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
