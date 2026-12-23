import { useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input } from '../../shared/components/Controls'

interface MNode {
  id: number
  parent: number | null
  text: string
}

const KEY = 'toolhub-mindmap'

const load = (): MNode[] => {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return [{ id: 1, parent: null, text: '中心主题' }]
    const parsed = JSON.parse(raw) as MNode[]
    if (!Array.isArray(parsed) || parsed.length === 0) return [{ id: 1, parent: null, text: '中心主题' }]
    return parsed
  } catch {
    return [{ id: 1, parent: null, text: '中心主题' }]
  }
}

const save = (nodes: MNode[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(nodes))
  } catch {
    /* 忽略写入失败 */
  }
}

const GAP = 46
const LEVEL = 200

export default function MindmapTool() {
  const [nodes, setNodes] = useState<MNode[]>(load)
  const [selected, setSelected] = useState(1)
  const [draft, setDraft] = useState('')
  const svgRef = useRef<SVGSVGElement | null>(null)

  const commit = (next: MNode[]) => {
    setNodes(next)
    save(next)
  }

  const { pos, width, height } = useMemo(() => {
    const children = new Map<number | null, MNode[]>()
    nodes.forEach((node) => {
      const list = children.get(node.parent) || []
      list.push(node)
      children.set(node.parent, list)
    })
    const map = new Map<number, { x: number; y: number }>()
    let cursor = 0
    let depthMax = 0
    const walk = (node: MNode, depth: number): number => {
      if (depth > depthMax) depthMax = depth
      const kids = children.get(node.id) || []
      let y = 0
      if (kids.length === 0) {
        y = cursor
        cursor += GAP
      } else {
        const ys = kids.map((kid) => walk(kid, depth + 1))
        y = (ys[0] + ys[ys.length - 1]) / 2
      }
      map.set(node.id, { x: depth * LEVEL + 90, y: y + 40 })
      return y
    }
    ;(children.get(null) || []).forEach((root) => walk(root, 0))
    return { pos: map, width: depthMax * LEVEL + 300, height: Math.max(cursor + 80, 240) }
  }, [nodes])

  const current = nodes.find((node) => node.id === selected)

  const addChild = () => {
    if (!current) return
    const id = Math.max(...nodes.map((node) => node.id)) + 1
    commit([...nodes, { id, parent: current.id, text: '新节点' }])
    setSelected(id)
  }

  const addSibling = () => {
    if (!current) return
    const id = Math.max(...nodes.map((node) => node.id)) + 1
    commit([...nodes, { id, parent: current.parent, text: '新节点' }])
    setSelected(id)
  }

  const remove = () => {
    if (!current || current.parent === null) return
    const doomed = new Set<number>([current.id])
    let changed = true
    while (changed) {
      changed = false
      nodes.forEach((node) => {
        if (node.parent !== null && doomed.has(node.parent) && !doomed.has(node.id)) {
          doomed.add(node.id)
          changed = true
        }
      })
    }
    commit(nodes.filter((node) => !doomed.has(node.id)))
    setSelected(current.parent)
  }

  const rename = () => {
    if (!current || !draft.trim()) return
    commit(nodes.map((node) => (node.id === current.id ? { ...node, text: draft.trim() } : node)))
    setDraft('')
  }

  const exportImage = () => {
    const svg = svgRef.current
    if (!svg) return
    const clone = svg.cloneNode(true) as SVGSVGElement
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    const source = new XMLSerializer().serializeToString(clone)
    const url = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml;charset=utf-8' }))
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const g = canvas.getContext('2d')
      if (g) {
        g.fillStyle = '#ffffff'
        g.fillRect(0, 0, canvas.width, canvas.height)
        g.drawImage(img, 0, 0)
        const link = document.createElement('a')
        link.href = canvas.toDataURL('image/png')
        link.download = '思维导图.png'
        link.click()
      }
      URL.revokeObjectURL(url)
    }
    img.src = url
  }

  const reset = () => {
    const fresh = [{ id: 1, parent: null, text: '中心主题' }]
    commit(fresh)
    setSelected(1)
  }

  return (
    <ToolLayout description="轻量思维导图：点子节点自动排布，支持重命名、删除、导出 PNG，内容自动存在本地">
      <Panel title="节点操作">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <Button onClick={addChild}>添加子节点</Button>
          <Button variant="ghost" onClick={addSibling}>添加同级</Button>
          <Button variant="ghost" onClick={remove} disabled={!current || current.parent === null}>删除节点</Button>
          <Button variant="ghost" onClick={exportImage}>导出 PNG</Button>
          <Button variant="ghost" onClick={reset}>重置</Button>
        </div>
        <div className="row" style={{ gap: 10, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Input value={draft} onChange={setDraft} placeholder={'重命名「' + (current ? current.text : '') + '」'} ariaLabel="节点名称" style={{ width: 260 }} />
          <Button variant="ghost" onClick={rename} disabled={!draft.trim()}>应用</Button>
          <span className="chip">共 {nodes.length} 个节点</span>
          <span className="chip">选中：{current ? current.text : '无'}</span>
        </div>
      </Panel>

      <Panel title="导图">
        <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 12, background: '#fff' }}>
          <svg ref={svgRef} width={width} height={height} viewBox={'0 0 ' + width + ' ' + height}>
            {nodes.map((node) => {
              if (node.parent === null) return null
              const from = pos.get(node.parent)
              const to = pos.get(node.id)
              if (!from || !to) return null
              const midX = (from.x + to.x) / 2
              return (
                <path
                  key={'edge-' + node.id}
                  d={'M ' + from.x + ' ' + from.y + ' C ' + midX + ' ' + from.y + ', ' + midX + ' ' + to.y + ', ' + to.x + ' ' + to.y}
                  fill="none"
                  stroke="#c7d2e0"
                  strokeWidth={1.6}
                />
              )
            })}
            {nodes.map((node) => {
              const point = pos.get(node.id)
              if (!point) return null
              const boxWidth = Math.max(72, node.text.length * 14 + 26)
              const isRoot = node.parent === null
              const active = node.id === selected
              return (
                <g key={node.id} onClick={() => { setSelected(node.id); setDraft(node.text) }} style={{ cursor: 'pointer' }}>
                  <rect
                    x={point.x - 10}
                    y={point.y - 16}
                    width={boxWidth}
                    height={32}
                    rx={isRoot ? 16 : 8}
                    fill={isRoot ? '#4f46e5' : active ? '#eef2ff' : '#f8fafc'}
                    stroke={active ? '#6366f1' : '#d6deea'}
                    strokeWidth={active ? 2 : 1}
                  />
                  <text
                    x={point.x + boxWidth / 2 - 10}
                    y={point.y + 5}
                    textAnchor="middle"
                    fontSize={13}
                    fill={isRoot ? '#ffffff' : '#334155'}
                  >
                    {node.text}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
        <p className="faint" style={{ marginTop: 10, marginBottom: 0, fontSize: 12.5 }}>
          点击节点选中后，用上方按钮添加子节点或同级节点；导出的是白底 PNG，可直接贴进文档。
        </p>
      </Panel>
    </ToolLayout>
  )
}
