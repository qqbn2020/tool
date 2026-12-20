import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './json-schema.module.css'

type Mode = 'generate' | 'validate'
type SchemaNode = Record<string, unknown>

const SAMPLE = `{
  "id": 1024,
  "name": "ToolHub",
  "email": "hi@example.com",
  "created_at": "2026-12-20",
  "active": true,
  "score": 4.5,
  "tags": ["tool", "web"],
  "owner": { "name": "qqbn", "site": "https://example.com" },
  "items": [{ "sku": "A-1", "price": 19.9, "stock": 3 }]
}`

function guessFormat(value: string): string | undefined {
  if (/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(value)) return 'email'
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'date'
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(value)) return 'date-time'
  if (/^https?:\/\//.test(value)) return 'uri'
  return undefined
}

function schemaFor(value: unknown): SchemaNode {
  if (value === null) return { type: 'null' }
  if (Array.isArray(value)) {
    if (value.length === 0) return { type: 'array', items: {} }
    return { type: 'array', items: mergeSchemas(value.map(schemaFor)) }
  }
  switch (typeof value) {
    case 'string': {
      const format = guessFormat(value)
      return format ? { type: 'string', format } : { type: 'string' }
    }
    case 'boolean':
      return { type: 'boolean' }
    case 'number':
      return Number.isInteger(value) ? { type: 'integer' } : { type: 'number' }
    case 'object': {
      const record = value as Record<string, unknown>
      const properties: Record<string, SchemaNode> = {}
      const required: string[] = []
      for (const [key, entry] of Object.entries(record)) {
        properties[key] = schemaFor(entry)
        if (entry !== null) required.push(key)
      }
      const schema: SchemaNode = { type: 'object', properties }
      if (required.length > 0) schema.required = required
      return schema
    }
    default:
      return {}
  }
}

function typeOfSchema(schema: SchemaNode): string | undefined {
  return typeof schema.type === 'string' ? schema.type : undefined
}

function mergeSchemas(schemas: SchemaNode[]): SchemaNode {
  if (schemas.length === 0) return {}
  const types = Array.from(new Set(schemas.map(typeOfSchema).filter(Boolean))) as string[]
  if (types.length === 1) {
    const type = types[0]
    if (type === 'object') {
      const properties: Record<string, SchemaNode[]> = {}
      for (const schema of schemas) {
        const props = (schema.properties as Record<string, SchemaNode>) ?? {}
        for (const [key, node] of Object.entries(props)) {
          ;(properties[key] ??= []).push(node)
        }
      }
      const merged: Record<string, SchemaNode> = {}
      for (const [key, nodes] of Object.entries(properties)) merged[key] = mergeSchemas(nodes)
      return { type: 'object', properties: merged }
    }
    if (type === 'array') {
      return { type: 'array', items: mergeSchemas(schemas.map((schema) => (schema.items as SchemaNode) ?? {})) }
    }
    return schemas[0]
  }
  if (types.length === 2 && types.includes('integer') && types.includes('number')) {
    return { type: 'number' }
  }
  return { anyOf: schemas.filter((schema, index) => schemas.findIndex((item) => JSON.stringify(item) === JSON.stringify(schema)) === index) }
}

interface Issue {
  path: string
  message: string
}

function matchesType(value: unknown, type: string): boolean {
  switch (type) {
    case 'object':
      return value !== null && typeof value === 'object' && !Array.isArray(value)
    case 'array':
      return Array.isArray(value)
    case 'string':
      return typeof value === 'string'
    case 'number':
      return typeof value === 'number'
    case 'integer':
      return typeof value === 'number' && Number.isInteger(value)
    case 'boolean':
      return typeof value === 'boolean'
    case 'null':
      return value === null
    default:
      return true
  }
}

function validateNode(value: unknown, schema: SchemaNode, path: string, issues: Issue[]): void {
  if (!schema || typeof schema !== 'object') return

  if (Array.isArray(schema.anyOf)) {
    const matched = (schema.anyOf as SchemaNode[]).some((candidate) => {
      const bucket: Issue[] = []
      validateNode(value, candidate, path, bucket)
      return bucket.length === 0
    })
    if (!matched) issues.push({ path, message: '没有任何 anyOf 分支匹配' })
    return
  }

  const declared = schema.type
  if (typeof declared === 'string' && !matchesType(value, declared)) {
    issues.push({ path, message: `类型应为 ${declared}，实际为 ${value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value}` })
    return
  }
  if (Array.isArray(declared) && !declared.some((type) => matchesType(value, String(type)))) {
    issues.push({ path, message: `类型应为 ${declared.join(' | ')}` })
    return
  }

  if (Array.isArray(schema.enum) && !schema.enum.some((item) => item === value)) {
    issues.push({ path, message: `取值不在枚举范围 ${JSON.stringify(schema.enum)}` })
  }

  if (typeof schema.minLength === 'number' && typeof value === 'string' && value.length < schema.minLength) {
    issues.push({ path, message: `字符串长度小于 ${schema.minLength}` })
  }

  if (typeof value === 'string' && typeof schema.format === 'string') {
    const format = schema.format
    const ok =
      (format === 'email' && /^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(value)) ||
      (format === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(value)) ||
      (format === 'date-time' && /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(value)) ||
      (format === 'uri' && /^[a-z][a-z0-9+.-]*:\/\//i.test(value))
    if (!ok) issues.push({ path, message: `不符合 ${format} 格式` })
  }

  if (matchesType(value, 'object')) {
    const record = value as Record<string, unknown>
    const required = Array.isArray(schema.required) ? (schema.required as string[]) : []
    for (const key of required) {
      if (!(key in record)) issues.push({ path: `${path}.${key}`, message: '缺少必填字段' })
    }
    const properties = (schema.properties as Record<string, SchemaNode>) ?? {}
    for (const [key, node] of Object.entries(properties)) {
      if (key in record) validateNode(record[key], node, `${path}.${key}`, issues)
    }
  }

  if (Array.isArray(value) && schema.items) {
    const itemSchema = schema.items as SchemaNode
    value.forEach((item, index) => validateNode(item, itemSchema, `${path}[${index}]`, issues))
  }
}

export default function JsonSchemaTool() {
  const [mode, setMode] = useState<Mode>('generate')
  const [sample, setSample] = useState(SAMPLE)
  const [schemaText, setSchemaText] = useState('')
  const [dataText, setDataText] = useState(SAMPLE)
  const toast = useToast()

  const generated = useMemo(() => {
    if (!sample.trim()) return { output: '', error: '' }
    try {
      const parsed = JSON.parse(sample)
      const schema = {
        $schema: 'http://json-schema.org/draft-07/schema#',
        title: 'Root',
        ...schemaFor(parsed),
      }
      return { output: JSON.stringify(schema, null, 2), error: '' }
    } catch (err) {
      return { output: '', error: err instanceof Error ? err.message : 'JSON 解析失败' }
    }
  }, [sample])

  const validation = useMemo(() => {
    if (!schemaText.trim() || !dataText.trim()) return null
    try {
      const schema = JSON.parse(schemaText) as SchemaNode
      const data = JSON.parse(dataText)
      const issues: Issue[] = []
      validateNode(data, schema, '$', issues)
      return { issues, error: '' }
    } catch (err) {
      return { issues: [], error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [schemaText, dataText])

  return (
    <ToolLayout
      title="JSON Schema 生成与校验"
      description="粘贴一份接口返回，自动生成 draft-07 Schema；也可以拿 Schema 校验数据并指出出错字段的路径"
    >
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'generate', label: '生成 Schema' },
            { value: 'validate', label: '校验数据' },
          ]}
        />
      </Panel>

      {mode === 'generate' && (
        <>
          <Panel
            title="JSON 样例"
            action={
              <div className="row">
                <Button variant="ghost" onClick={() => setSample(SAMPLE)}>
                  填入示例
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSample('')
                    setSchemaText('')
                  }}
                >
                  清空
                </Button>
              </div>
            }
          >
            <TextBox value={sample} onChange={setSample} rows={12} placeholder={SAMPLE} />
            {generated.error && <div className={styles.error}>✗ {generated.error}</div>}
          </Panel>

          <Panel
            title="生成的 Schema"
            action={
              <div className="row">
                <Button
                  variant="ghost"
                  disabled={!generated.output}
                  onClick={() => {
                    setSchemaText(generated.output)
                    setMode('validate')
                    toast('已带入校验面板', 'success')
                  }}
                >
                  拿去校验
                </Button>
                <Button
                  disabled={!generated.output}
                  onClick={async () => {
                    if (await copyText(generated.output)) toast('已复制 Schema', 'success')
                    else toast('复制失败', 'error')
                  }}
                >
                  复制
                </Button>
              </div>
            }
          >
            <ResultBox value={generated.output} rows={16} placeholder="Schema 会显示在这里…" />
          </Panel>
        </>
      )}

      {mode === 'validate' && (
        <>
          <Panel title="Schema 与数据">
            <div className={styles.split}>
              <div>
                <div className={styles.label}>JSON Schema</div>
                <TextBox value={schemaText} onChange={setSchemaText} rows={14} placeholder="粘贴或先生成 Schema…" />
              </div>
              <div>
                <div className={styles.label}>待校验 JSON</div>
                <TextBox value={dataText} onChange={setDataText} rows={14} placeholder={SAMPLE} />
              </div>
            </div>
          </Panel>

          <Panel
            title="校验结果"
            action={
              validation && !validation.error ? (
                <span className={`chip ${validation.issues.length === 0 ? 'chip-ok' : 'chip-warn'}`}>
                  {validation.issues.length === 0 ? '全部通过' : `${validation.issues.length} 处问题`}
                </span>
              ) : undefined
            }
          >
            {!validation && <div className={styles.empty}>填入 Schema 与数据后自动校验</div>}
            {validation?.error && <div className={styles.error}>✗ {validation.error}</div>}
            {validation && !validation.error && validation.issues.length === 0 && (
              <div className={styles.ok}>✓ 数据结构符合 Schema</div>
            )}
            {validation && validation.issues.length > 0 && (
              <div className={styles.tableWrap}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: 240 }}>路径</th>
                      <th>问题</th>
                    </tr>
                  </thead>
                  <tbody>
                    {validation.issues.map((issue, index) => (
                      <tr key={`${issue.path}-${index}`}>
                        <td className="mono">{issue.path}</td>
                        <td>{issue.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
