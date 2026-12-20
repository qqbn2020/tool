import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const flatten = (value: unknown, sep: string, prefix = '', out: Record<string, unknown> = {}): Record<string, unknown> => {
  if (Array.isArray(value)) {
    if (value.length === 0) out[prefix || ''] = []
    value.forEach((item, index) => flatten(item, sep, prefix ? `${prefix}${sep}${index}` : String(index), out))
    return out
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    if (entries.length === 0) out[prefix || ''] = {}
    for (const [key, item] of entries) flatten(item, sep, prefix ? `${prefix}${sep}${key}` : key, out)
    return out
  }
  out[prefix || ''] = value
  return out
}

const unflatten = (flat: Record<string, unknown>, sep: string): unknown => {
  const root: Record<string, unknown> | unknown[] = {}
  for (const [path, value] of Object.entries(flat)) {
    const segments = path.split(sep).filter(Boolean)
    if (segments.length === 0) continue
    let cursor: Record<string, unknown> | unknown[] = root
    segments.forEach((segment, index) => {
      const last = index === segments.length - 1
      const key = /^\d+$/.test(segment) ? Number(segment) : segment
      if (last) {
        ;(cursor as Record<string | number, unknown>)[key] = value
        return
      }
      const nextSegment = segments[index + 1]
      const nextIsIndex = /^\d+$/.test(nextSegment)
      const existing = (cursor as Record<string | number, unknown>)[key]
      if (existing === undefined) {
        const created: unknown = nextIsIndex ? [] : {}
        ;(cursor as Record<string | number, unknown>)[key] = created
        cursor = created as Record<string, unknown> | unknown[]
      } else {
        cursor = existing as Record<string, unknown> | unknown[]
      }
    })
  }
  return Array.isArray(root) ? root : root
}

const SAMPLE = `{
  "user": { "id": 1, "name": "工具站", "tags": ["a", "b"] },
  "meta": { "created": "2026-12-20", "count": 2 }
}`

export default function JsonFlattenTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const [mode, setMode] = useState<'flatten' | 'unflatten'>('flatten')
  const [sep, setSep] = useState('.')
  const toast = useToast()

  const out = useMemo(() => {
    try {
      const data = JSON.parse(raw)
      if (mode === 'flatten') {
        if (typeof data !== 'object' || data === null) throw new Error('顶层需要是对象或数组')
        const flat = flatten(data, sep || '.')
        return { error: '', value: JSON.stringify(flat, null, 2), count: Object.keys(flat).length }
      }
      if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new Error('扁平化还原需要对象形式的键值表')
      const nested = unflatten(data as Record<string, unknown>, sep || '.')
      return { error: '', value: JSON.stringify(nested, null, 2), count: Object.keys(data).length }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '处理失败', value: '', count: 0 }
    }
  }, [raw, mode, sep])

  return (
    <ToolLayout title="JSON 扁平化与还原" description="埋点表、Excel 导出、环境变量都喜欢扁平的 a.b.c，来回转一次就不用写脚本了">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as 'flatten' | 'unflatten')}
            options={[
              { value: 'flatten', label: '嵌套 → 扁平' },
              { value: 'unflatten', label: '扁平 → 嵌套' },
            ]}
          />
        }
      >
        <TextBox value={raw} onChange={setRaw} rows={9} placeholder='{"a":{"b":1}}' />
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="分隔符" inline hint="建议 . 或 /">
            <Input value={sep} onChange={setSep} placeholder="." ariaLabel="分隔符" />
          </Field>
          <Button
            variant="ghost"
            onClick={() => copyText(out.value).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制结果
          </Button>
        </div>
      </Panel>

      <Panel title="结果">
        {out.error ? (
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        ) : (
          <>
            <ResultBox value={out.value} rows={12} />
            <p className="mono faint" style={{ marginTop: 10 }}>{out.count} 个顶层条目</p>
            <p className="faint" style={{ marginTop: 8 }}>
              数组下标会被写成纯数字段（<code className="mono">tags.0</code>），还原时遇到纯数字段自动建数组；
              键名本身含分隔符（如 <code className="mono">a.b</code>）会与层级混淆，报表场景建议换 <code className="mono">/</code>。
            </p>
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
