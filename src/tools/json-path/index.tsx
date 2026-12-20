import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './json-path.module.css'

type Segment = { type: 'key'; key: string } | { type: 'index'; index: number } | { type: 'wildcard' } | { type: 'all' }

function parsePath(input: string): Segment[] | string {
  const cleaned = input.trim().replace(/^\$\.?/, '')
  if (!cleaned) return []
  const segments: Segment[] = []
  let buffer = ''
  let index = 0
  const flushKey = () => {
    if (buffer.trim()) {
      segments.push({ type: 'key', key: buffer.trim() })
      buffer = ''
    }
  }
  while (index < cleaned.length) {
    const char = cleaned[index]
    if (char === '.') {
      flushKey()
      index += 1
    } else if (char === '[') {
      flushKey()
      const end = cleaned.indexOf(']', index)
      if (end < 0) return '方括号未闭合'
      const inner = cleaned.slice(index + 1, end).trim()
      if (inner === '*') segments.push({ type: 'all' })
      else if (/^\d+$/.test(inner)) segments.push({ type: 'index', index: Number(inner) })
      else if (/^['"].*['"]$/.test(inner)) segments.push({ type: 'key', key: inner.slice(1, -1) })
      else return `无法识别的下标：[${inner}]`
      index = end + 1
    } else if (char === '*') {
      flushKey()
      segments.push({ type: 'wildcard' })
      index += 1
    } else {
      buffer += char
      index += 1
    }
  }
  flushKey()
  return segments
}

interface Hit {
  path: string
  value: unknown
}

function query(root: unknown, segments: Segment[]): Hit[] {
  let current: Hit[] = [{ path: '$', value: root }]
  for (const segment of segments) {
    const next: Hit[] = []
    for (const hit of current) {
      const value = hit.value
      if (segment.type === 'key') {
        if (value && typeof value === 'object' && !Array.isArray(value)) {
          const obj = value as Record<string, unknown>
          if (Object.hasOwn(obj, segment.key)) next.push({ path: `${hit.path}.${segment.key}`, value: obj[segment.key] })
        }
      } else if (segment.type === 'index') {
        if (Array.isArray(value) && segment.index < value.length) {
          next.push({ path: `${hit.path}[${segment.index}]`, value: value[segment.index] })
        }
      } else if (segment.type === 'wildcard') {
        if (value && typeof value === 'object' && !Array.isArray(value)) {
          for (const key of Object.keys(value as Record<string, unknown>)) {
            next.push({ path: `${hit.path}.${key}`, value: (value as Record<string, unknown>)[key] })
          }
        } else if (Array.isArray(value)) {
          value.forEach((item, i) => next.push({ path: `${hit.path}[${i}]`, value: item }))
        }
      } else {
        if (Array.isArray(value)) {
          value.forEach((item, i) => next.push({ path: `${hit.path}[${i}]`, value: item }))
        }
      }
    }
    current = next
    if (current.length === 0) break
  }
  return current
}

const SAMPLE = `{
  "user": { "name": "Ada", "tags": ["math", "code"] },
  "items": [
    { "id": 1, "price": 19.9 },
    { "id": 2, "price": 5 }
  ]
}`

export default function JsonPathTool() {
  const [json, setJson] = useState(SAMPLE)
  const [path, setPath] = useState('items[*].price')
  const toast = useToast()

  const { hits, error, text } = useMemo(() => {
    let root: unknown
    try {
      root = JSON.parse(json)
    } catch (err) {
      return { hits: [] as Hit[], error: `JSON 解析失败：${(err as Error).message}`, text: '' }
    }
    const segments = parsePath(path)
    if (typeof segments === 'string') return { hits: [], error: segments, text: '' }
    const result = query(root, segments)
    return {
      hits: result,
      error: '',
      text: result.map((hit) => `${hit.path} = ${JSON.stringify(hit.value)}`).join('\n'),
    }
  }, [json, path])

  const display = (value: unknown): string => {
    const raw = JSON.stringify(value)
    if (raw === undefined) return 'undefined'
    return raw.length > 200 ? `${raw.slice(0, 200)}…` : raw
  }

  return (
    <ToolLayout title="JSON 路径查询" description="点路径 + 数组下标 + * 通配，一次取出所有命中值">
      <Panel title="JSON 数据">
        <TextBox value={json} onChange={setJson} rows={9} mono placeholder="粘贴 JSON" />
      </Panel>

      <Panel
        title="路径表达式"
        action={
          <Button
            disabled={!text}
            onClick={async () => {
              if (await copyText(text)) toast('已复制结果', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制结果
          </Button>
        }
      >
        <Field label="例如 user.name、items[0].price、items[*].id、user.*">
          <Input value={path} onChange={setPath} placeholder="a.b[0].c" ariaLabel="JSON 路径" />
        </Field>
        {error ? (
          <div className={styles.error}>{error}</div>
        ) : (
          <>
            <div className={styles.count}>命中 {hits.length} 条</div>
            <div className={styles.hits}>
              {hits.length === 0 && <span className={styles.faint}>没有匹配的路径</span>}
              {hits.map((hit) => (
                <div key={hit.path} className={styles.hit}>
                  <span className={styles.path}>{hit.path}</span>
                  <span className={styles.value}>{display(hit.value)}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
