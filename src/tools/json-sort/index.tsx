import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'alpha' | 'natural' | 'alphaIgnoreCase'

const naturalCompare = (left: string, right: string): number =>
  left.localeCompare(right, 'zh-Hans-CN', { numeric: true, sensitivity: 'base' })

const sortValue = (value: unknown, mode: Mode, deep: boolean): unknown => {
  if (Array.isArray(value)) return value.map((item) => (deep ? sortValue(item, mode, deep) : item))
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    entries.sort((a, b) => {
      if (mode === 'natural') return naturalCompare(a[0], b[0])
      if (mode === 'alphaIgnoreCase') return a[0].toLowerCase() < b[0].toLowerCase() ? -1 : a[0].toLowerCase() > b[0].toLowerCase() ? 1 : 0
      return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0
    })
    const out: Record<string, unknown> = {}
    for (const [key, item] of entries) out[key] = deep ? sortValue(item, mode, deep) : item
    return out
  }
  return value
}

const collectKeys = (value: unknown, acc = new Set<string>()): Set<string> => {
  if (Array.isArray(value)) value.forEach((item) => collectKeys(item, acc))
  else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      acc.add(key)
      collectKeys(item, acc)
    }
  }
  return acc
}

const SAMPLE = `{
  "zeta": 1,
  "alpha": { "item10": true, "item2": false },
  "Beta": [3, 1, 2],
  "gamma": null
}`

export default function JsonSortTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const [mode, setMode] = useState<Mode>('alpha')
  const [deep, setDeep] = useState<'deep' | 'shallow'>('deep')
  const [indent, setIndent] = useState('2')
  const toast = useToast()

  const out = useMemo(() => {
    try {
      const data = JSON.parse(raw)
      const sorted = sortValue(data, mode, deep === 'deep')
      const keys = [...collectKeys(data)].sort()
      return {
        error: '',
        value: JSON.stringify(sorted, null, Math.max(0, Math.min(8, Number(indent) || 2))),
        count: keys.length,
        keys: keys.slice(0, 40).join(', '),
      }
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'JSON 解析失败', value: '', count: 0, keys: '' }
    }
  }, [raw, mode, deep, indent])

  return (
    <ToolLayout title="JSON 键排序" description="同一份配置两次导出顺序不同就没法比 diff；先排序再比，差异一眼就看出来">
      <Panel
        title="JSON"
        action={
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as Mode)}
            options={[
              { value: 'alpha', label: '字母序' },
              { value: 'natural', label: '自然序' },
              { value: 'alphaIgnoreCase', label: '忽略大小写' },
            ]}
          />
        }
      >
        <TextBox value={raw} onChange={setRaw} rows={9} placeholder='{"b":1,"a":2}' />
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="范围" inline>
            <Segmented
              value={deep}
              onChange={(value) => setDeep(value as 'deep' | 'shallow')}
              options={[
                { value: 'deep', label: '递归排序' },
                { value: 'shallow', label: '仅顶层' },
              ]}
            />
          </Field>
          <Field label="缩进" inline hint="0 = 单行">
            <input
              value={indent}
              onChange={(event) => setIndent(event.target.value)}
              type="number"
              min={0}
              max={8}
              aria-label="缩进"
              style={{ width: 90, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)' }}
            />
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
            <p className="mono faint" style={{ marginTop: 10, wordBreak: 'break-all' }}>共 {out.count} 个不同的键：{out.keys}</p>
            <p className="faint" style={{ marginTop: 8 }}>
              数组元素顺序一律保留（数组的顺序本身有语义），只重排对象键；「自然序」会把 item2 排在 item10 前面。
            </p>
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
