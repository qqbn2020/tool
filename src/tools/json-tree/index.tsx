import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

function typeOf(v: unknown) {
  if (v === null) return 'null'
  if (Array.isArray(v)) return 'array'
  return typeof v
}

function preview(v: unknown): string {
  const t = typeOf(v)
  if (t === 'array') return `Array(${(v as unknown[]).length})`
  if (t === 'object') return `{${Object.keys(v as object).length} 个字段}`
  if (t === 'string') {
    const s = v as string
    return `"${s.length > 40 ? s.slice(0, 40) + '…' : s}"`
  }
  return String(v)
}

function Node({ name, value, depth, filter, expanded, toggle }: {
  name: string
  value: unknown
  depth: number
  filter: string
  expanded: Set<string>
  toggle: (path: string, defaultOpen: boolean) => void
}) {
  const path = `${depth}:${name}`
  const t = typeOf(value)
  const isBranch = t === 'object' || t === 'array'
  const keyMatch = filter ? name.toLowerCase().includes(filter.toLowerCase()) : false
  const open = filter ? true : expanded.has(path)

  if (!isBranch) {
    return (
      <div style={{ paddingLeft: depth * 16, fontFamily: 'var(--mono, monospace)', fontSize: 13, lineHeight: 1.9 }}>
        <span style={{ color: 'var(--fg-muted)' }}>{name}</span>
        <span className="faint">: </span>
        <span style={{ color: t === 'string' ? '#10b981' : t === 'number' ? '#f59e0b' : '#8b5cf6' }}>{preview(value)}</span>
        <span className="faint" style={{ fontSize: 11 }}> · {t}</span>
      </div>
    )
  }

  const children: [string, unknown][] = Array.isArray(value)
    ? value.map((v, i) => [`[${i}]`, v])
    : Object.entries(value as Record<string, unknown>)

  return (
    <div>
      <div
        onClick={() => toggle(path, open)}
        style={{
          paddingLeft: depth * 16, cursor: 'pointer', fontFamily: 'var(--mono, monospace)',
          fontSize: 13, lineHeight: 1.9, userSelect: 'none',
          color: keyMatch ? 'var(--accent, #0ea5e9)' : undefined,
        }}
      >
        <span className="faint">{open ? '▾' : '▸'} </span>
        <span style={{ color: 'var(--fg-muted)' }}>{name}</span>
        <span className="faint">: </span>
        <span>{preview(value)}</span>
      </div>
      {open && children.map(([k, v]) => (
        <Node key={k} name={k} value={v} depth={depth + 1} filter={filter} expanded={expanded} toggle={toggle} />
      ))}
    </div>
  )
}

export default function JsonTreeTool() {
  const [text, setText] = useState('{"user":{"name":"ToolHub","tags":["json","viewer"],"meta":{"plan":"free","quota":900}},"ok":true,"list":[1,2,3]}')
  const [filter, setFilter] = useState('')
  const [expanded, setExpanded] = useState<Set<string>>(new Set(['0:root']))
  const toast = useToast()

  const parsed = useMemo(() => {
    try {
      if (!text.trim()) return { data: undefined, error: '' }
      return { data: JSON.parse(text), error: '' }
    } catch (err) {
      return { data: undefined, error: err instanceof Error ? err.message : 'JSON 解析失败' }
    }
  }, [text])

  const toggle = (path: string, defaultOpen: boolean) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else if (defaultOpen) next.delete(path)
      else next.add(path)
      return next
    })
  }

  return (
    <ToolLayout description="把 JSON 渲染成可折叠的树，一眼看清嵌套层级和每个节点的类型，输入为空时用示例数据演示">
      <Panel title="JSON 输入">
        <TextBox value={text} onChange={setText} rows={8} placeholder='粘贴 JSON，例如 {"a":1,"b":[2,3]}' />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="高亮包含该文字的键名">
            <Input value={filter} onChange={setFilter} placeholder="例如 name" />
          </Field>
        </div>
        {parsed.error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>JSON 格式错误：{parsed.error}</p>}
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button variant="ghost" onClick={() => { setText('') }}>清空</Button>
          <Button variant="ghost" onClick={() => {
            if (text) { void navigator.clipboard.writeText(text); toast('已复制原始 JSON', 'success') }
          }}>复制原文</Button>
        </div>
      </Panel>

      {!parsed.error && text.trim() && (
        <Panel title="结构" action={<span className="chip">{expanded.size} 个已展开</span>}>
          <div style={{ maxHeight: 520, overflow: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: 12, background: 'var(--surface-2)' }}>
            <Node name="root" value={parsed.data} depth={0} filter={filter} expanded={expanded} toggle={toggle} />
          </div>
        </Panel>
      )}
    </ToolLayout>
  )
}
