import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './json-diff.module.css'

type ChangeType = 'added' | 'removed' | 'changed'

interface Change {
  type: ChangeType
  path: string
  before: string
  after: string
}

const SAMPLE_A = `{
  "id": 1024,
  "name": "ToolHub",
  "email": "hi@example.com",
  "tags": ["tool", "web"],
  "owner": { "name": "qqbn", "site": "https://example.com" },
  "active": true
}`

const SAMPLE_B = `{
  "id": 1024,
  "name": "ToolHub 2.0",
  "email": "hi@example.com",
  "tags": ["tool", "web", "local"],
  "owner": { "name": "qqbn", "site": "https://qqbn2020.github.io" },
  "active": true,
  "version": "2.0"
}`

const show = (value: unknown): string => {
  if (value === undefined) return '—'
  if (typeof value === 'string') return `"${value}"`
  return JSON.stringify(value)
}

function flatten(value: unknown, path: string, out: Map<string, unknown>): void {
  if (Array.isArray(value)) {
    if (value.length === 0) out.set(path, [])
    value.forEach((item, index) => flatten(item, `${path}[${index}]`, out))
    return
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    if (entries.length === 0) out.set(path, {})
    for (const [key, child] of entries) {
      const next = path ? `${path}.${key}` : key
      flatten(child, next, out)
    }
    return
  }
  out.set(path, value)
}

function diff(a: unknown, b: unknown): Change[] {
  const flatA = new Map<string, unknown>()
  const flatB = new Map<string, unknown>()
  flatten(a, '', flatA)
  flatten(b, '', flatB)

  const changes: Change[] = []
  for (const [path, before] of flatA) {
    if (!flatB.has(path)) {
      changes.push({ type: 'removed', path: path || '(根)', before: show(before), after: '—' })
      continue
    }
    const after = flatB.get(path)
    if (show(before) !== show(after)) {
      changes.push({ type: 'changed', path: path || '(根)', before: show(before), after: show(after) })
    }
  }
  for (const [path, after] of flatB) {
    if (!flatA.has(path)) {
      changes.push({ type: 'added', path: path || '(根)', before: '—', after: show(after) })
    }
  }
  return changes.sort((left, right) => (left.path < right.path ? -1 : left.path > right.path ? 1 : 0))
}

const LABEL: Record<ChangeType, string> = { added: '新增', removed: '删除', changed: '修改' }

export default function JsonDiffTool() {
  const [left, setLeft] = useState(SAMPLE_A)
  const [right, setRight] = useState(SAMPLE_B)
  const [ignoreOrder, setIgnoreOrder] = useState(false)
  const toast = useToast()

  const { changes, error } = useMemo(() => {
    if (!left.trim() || !right.trim()) return { changes: [] as Change[], error: '' }
    try {
      const normalize = (text: string) => JSON.parse(text)
      const a = normalize(left)
      const b = normalize(right)
      const result = diff(a, b)
      if (!ignoreOrder) return { changes: result, error: '' }
      return {
        changes: result.filter((change) => !change.path.includes('[')),
        error: '',
      }
    } catch (exception) {
      return { changes: [] as Change[], error: exception instanceof Error ? exception.message : 'JSON 解析失败' }
    }
  }, [left, right, ignoreOrder])

  const counts = {
    added: changes.filter((change) => change.type === 'added').length,
    removed: changes.filter((change) => change.type === 'removed').length,
    changed: changes.filter((change) => change.type === 'changed').length,
  }

  const text = changes.map((change) => `${LABEL[change.type]} ${change.path}: ${change.before} → ${change.after}`).join('\n')

  return (
    <ToolLayout
      title="JSON 结构对比"
      description="把两段 JSON 摊平成「字段路径 → 值」再逐项比对，数组按下标对齐，差异一行一条"
    >
      <div className={styles.columns}>
        <Panel
          title="JSON A（原）"
          action={
            <Button variant="ghost" onClick={() => setLeft(SAMPLE_A)}>
              示例
            </Button>
          }
        >
          <TextBox value={left} onChange={setLeft} rows={12} placeholder="粘贴第一段 JSON…" />
        </Panel>
        <Panel
          title="JSON B（新）"
          action={
            <Button variant="ghost" onClick={() => setRight(SAMPLE_B)}>
              示例
            </Button>
          }
        >
          <TextBox value={right} onChange={setRight} rows={12} placeholder="粘贴第二段 JSON…" />
        </Panel>
      </div>

      {error && <div className={styles.error}>JSON 解析失败：{error}</div>}

      <Panel
        title="差异列表"
        action={
          <div className="row">
            <span className="chip chip-ok">新增 {counts.added}</span>
            <span className="chip">删除 {counts.removed}</span>
            <span className="chip">{`修改 ${counts.changed}`}</span>
            <Button
              disabled={!text}
              onClick={async () => {
                if (await copyText(text)) toast('已复制差异文本', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制
            </Button>
          </div>
        }
      >
        <label className={styles.checkbox}>
          <input type="checkbox" checked={ignoreOrder} onChange={(event) => setIgnoreOrder(event.target.checked)} />
          只比对象字段，忽略数组元素差异
        </label>
        {changes.length === 0 ? (
          <div className={styles.same}>{error ? '请先修正 JSON 语法' : '两段 JSON 结构完全一致 🎉'}</div>
        ) : (
          <div className={styles.tableWrap}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 64 }}>类型</th>
                  <th>路径</th>
                  <th>原值</th>
                  <th>新值</th>
                </tr>
              </thead>
              <tbody>
                {changes.map((change) => (
                  <tr key={`${change.type}-${change.path}`}>
                    <td>
                      <span className={`${styles.tag} ${styles[change.type]}`}>{LABEL[change.type]}</span>
                    </td>
                    <td className="mono">{change.path}</td>
                    <td className={`mono ${styles.value}`}>{change.before}</td>
                    <td className={`mono ${styles.value}`}>{change.after}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
