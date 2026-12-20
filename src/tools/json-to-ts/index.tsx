import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './json-to-ts.module.css'

interface Ctx {
  interfaces: { name: string; body: string[] }[]
  used: Set<string>
  cache: Map<string, string>
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  if (value && typeof value === 'object') {
    return `{${Object.keys(value as Record<string, unknown>)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify((value as Record<string, unknown>)[key])}`)
      .join(',')}}`
  }
  return JSON.stringify(value) ?? 'undefined'
}

function pascalCase(input: string): string {
  const cleaned = input.replace(/[^a-zA-Z0-9]+/g, ' ').trim()
  if (!cleaned) return 'Item'
  const name = cleaned
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
  return /^[0-9]/.test(name) ? `T${name}` : name
}

function uniqueName(base: string, used: Set<string>): string {
  if (!used.has(base)) return base
  let index = 2
  while (used.has(`${base}${index}`)) index++
  return `${base}${index}`
}

function keyName(key: string): string {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : `'${key.replace(/'/g, "\\'")}'`
}

function typeOf(value: unknown, hint: string, ctx: Ctx): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) {
    if (value.length === 0) return 'unknown[]'
    const types = Array.from(new Set(value.map((item) => typeOf(item, hint, ctx))))
    if (types.length === 1) return types[0].includes('|') ? `Array<${types[0]}>` : `${types[0]}[]`
    return `Array<${types.join(' | ')}>`
  }
  switch (typeof value) {
    case 'string':
      return 'string'
    case 'number':
      return 'number'
    case 'boolean':
      return 'boolean'
    case 'object':
      return declareInterface(value as Record<string, unknown>, hint, ctx)
    default:
      return 'unknown'
  }
}

function declareInterface(obj: Record<string, unknown>, hint: string, ctx: Ctx): string {
  const signature = stableStringify(obj)
  const cached = ctx.cache.get(signature)
  if (cached) return cached

  const name = uniqueName(pascalCase(hint), ctx.used)
  ctx.used.add(name)
  ctx.cache.set(signature, name)

  const body: string[] = []
  ctx.interfaces.push({ name, body })
  for (const [key, value] of Object.entries(obj)) {
    body.push(`  ${keyName(key)}: ${typeOf(value, key, ctx)};`)
  }
  return name
}

function renderBlock(item: { name: string; body: string[] }, keyword: 'interface' | 'type'): string {
  return keyword === 'interface'
    ? `export interface ${item.name} {\n${item.body.join('\n')}\n}`
    : `export type ${item.name} = {\n${item.body.join('\n')}\n}`
}

function generate(source: string, rootName: string, keyword: 'interface' | 'type'): string {
  const parsed: unknown = JSON.parse(source)
  const ctx: Ctx = { interfaces: [], used: new Set(), cache: new Map() }
  const root = pascalCase(rootName) || 'Root'
  const blocks = () => ctx.interfaces.map((item) => renderBlock(item, keyword))

  if (Array.isArray(parsed)) {
    const itemType = typeOf(parsed, `${root}Item`, ctx)
    return [...blocks(), `export type ${root} = ${itemType}`].join('\n\n')
  }

  if (parsed && typeof parsed === 'object') {
    declareInterface(parsed as Record<string, unknown>, root, ctx)
    return blocks().join('\n\n')
  }

  return `export type ${root} = ${typeOf(parsed, root, ctx)}`
}

const SAMPLE = `{
  "id": 1024,
  "name": "ToolHub",
  "active": true,
  "tags": ["tool", "web"],
  "owner": { "name": "qqbn", "email": "hi@example.com" },
  "items": [{ "sku": "A-1", "price": 19.9 }]
}`

export default function JsonToTsTool() {
  const [input, setInput] = useState('')
  const [rootName, setRootName] = useState('Root')
  const [keyword, setKeyword] = useState<'interface' | 'type'>('interface')
  const toast = useToast()

  const { output, error } = useMemo(() => {
    if (!input.trim()) return { output: '', error: '' }
    try {
      return { output: generate(input, rootName, keyword), error: '' }
    } catch (err) {
      return { output: '', error: err instanceof Error ? err.message : 'JSON 解析失败' }
    }
  }, [input, rootName, keyword])

  return (
    <ToolLayout title="JSON 转 TypeScript" description="把 JSON 数据粘贴进来，自动推断类型并生成可直接使用的 TS 定义">
      <Panel
        title="JSON 输入"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setInput(SAMPLE)}>
              填入示例
            </Button>
            <Button variant="ghost" onClick={() => setInput('')}>
              清空
            </Button>
          </div>
        }
      >
        <TextBox value={input} onChange={setInput} placeholder={SAMPLE} rows={10} />
        <div className={styles.options}>
          <Field label="根类型名">
            <Input value={rootName} onChange={setRootName} placeholder="Root" ariaLabel="根类型名" style={{ width: 140 }} />
          </Field>
          <Field label="声明方式">
            <Segmented
              value={keyword}
              onChange={setKeyword}
              options={[
                { value: 'interface', label: 'interface' },
                { value: 'type', label: 'type' },
              ]}
            />
          </Field>
        </div>
        {error && <div className={styles.error}>✗ {error}</div>}
      </Panel>

      <Panel
        title="TypeScript 定义"
        action={
          <Button
            disabled={!output}
            onClick={async () => {
              if (await copyText(output)) toast('已复制类型定义', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={output} rows={16} placeholder="生成的 TypeScript 会显示在这里…" />
      </Panel>
    </ToolLayout>
  )
}
