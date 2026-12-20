import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const BASE_SAMPLE = `{
  "name": "toolhub",
  "server": { "host": "0.0.0.0", "port": 80, "tls": false },
  "plugins": ["base", "image"]
}`

const PATCH_SAMPLE = `{
  "server": { "port": 443, "tls": true },
  "plugins": ["dev", "secure"],
  "debug": true
}`

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const deepMerge = (
  base: Record<string, unknown>,
  patch: Record<string, unknown>,
  arrays: 'replace' | 'concat',
  conflicts: string[],
  path = '',
): Record<string, unknown> => {
  const result: Record<string, unknown> = { ...base }
  for (const [key, value] of Object.entries(patch)) {
    const full = path ? `${path}.${key}` : key
    const current = result[key]
    if (isPlainObject(current) && isPlainObject(value)) {
      result[key] = deepMerge(current, value, arrays, conflicts, full)
      continue
    }
    if (Array.isArray(current) && Array.isArray(value)) {
      if (arrays === 'concat') {
        result[key] = [...current, ...value.filter((item) => !current.some((exist) => JSON.stringify(exist) === JSON.stringify(item)))]
      } else {
        conflicts.push(`${full}（数组被覆盖：${current.length} → ${value.length}）`)
        result[key] = value
      }
      continue
    }
    if (current !== undefined) {
      conflicts.push(`${full}（${JSON.stringify(current)} → ${JSON.stringify(value)}）`)
    }
    result[key] = value
  }
  return result
}

export default function JsonMergeTool() {
  const [base, setBase] = useState(BASE_SAMPLE)
  const [patch, setPatch] = useState(PATCH_SAMPLE)
  const [arrays, setArrays] = useState<'replace' | 'concat'>('concat')
  const toast = useToast()

  const out = useMemo(() => {
    try {
      const left = JSON.parse(base)
      const right = JSON.parse(patch)
      if (!isPlainObject(left) || !isPlainObject(right)) return { error: '两份输入都必须是 JSON 对象', value: '', conflicts: [] as string[] }
      const conflicts: string[] = []
      const merged = deepMerge(left, right, arrays, conflicts)
      return { error: '', value: JSON.stringify(merged, null, 2), conflicts }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '解析失败', value: '', conflicts: [] as string[] }
    }
  }, [base, patch, arrays])

  return (
    <ToolLayout title="JSON 深度合并" description="默认配置 + 环境覆盖 = 最终配置，标出被改掉的键，避免上线才发现端口不对">
      <Panel title="输入">
        <div className="grid2" style={{ gap: 12 }}>
          <Field label="基础 JSON（被覆盖）">
            <TextBox value={base} onChange={setBase} rows={10} placeholder='{"a":1}' />
          </Field>
          <Field label="补丁 JSON（覆盖方）">
            <TextBox value={patch} onChange={setPatch} rows={10} placeholder='{"a":2}' />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12, gap: 12, alignItems: 'center' }}>
          <Segmented
            value={arrays}
            onChange={(value) => setArrays(value as 'replace' | 'concat')}
            options={[
              { value: 'concat', label: '数组合并去重' },
              { value: 'replace', label: '数组直接覆盖' },
            ]}
          />
          <Button
            variant="ghost"
            disabled={!out.value}
            onClick={() => copyText(out.value).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制结果
          </Button>
        </div>
      </Panel>

      <Panel title="合并结果">
        {out.error ? (
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        ) : (
          <>
            <ResultBox value={out.value} rows={12} />
            <p className="faint" style={{ marginTop: 10 }}>冲突 {out.conflicts.length} 处</p>
            {out.conflicts.map((item) => (
              <p key={item} className="mono" style={{ margin: '3px 0', fontSize: 12.5, color: 'var(--warning)' }}>· {item}</p>
            ))}
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
