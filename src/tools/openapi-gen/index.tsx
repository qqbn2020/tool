import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `{
  "id": 1,
  "title": "示例文章",
  "published": true,
  "views": 128,
  "rating": 4.5,
  "tags": ["前端", "工具"],
  "author": { "name": "张三", "email": "a@b.com" },
  "createdAt": "2026-12-20T10:00:00Z"
}`

type Schema = {
  type: string
  format?: string
  properties?: Record<string, Schema>
  items?: Schema
  example?: unknown
}

const infer = (value: unknown, depth = 0): Schema => {
  if (value === null) return { type: 'string', example: null }
  if (Array.isArray(value)) {
    const first = value.find(item => item !== null && item !== undefined)
    return { type: 'array', items: first === undefined ? { type: 'string' } : infer(first, depth + 1) }
  }
  if (typeof value === 'object') {
    const properties: Record<string, Schema> = {}
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (depth > 6) continue
      properties[key] = infer(item, depth + 1)
    }
    return { type: 'object', properties }
  }
  if (typeof value === 'boolean') return { type: 'boolean', example: value }
  if (typeof value === 'number') {
    const isInt = Number.isInteger(value)
    return { type: isInt ? 'integer' : 'number', example: value }
  }
  const text = String(value)
  const format = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text)
    ? 'date-time'
    : /^\d{4}-\d{2}-\d{2}$/.test(text)
      ? 'date'
      : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)
        ? 'email'
        : /^https?:\/\//.test(text)
          ? 'uri'
          : undefined
  return format ? { type: 'string', format, example: text } : { type: 'string', example: text }
}

export default function OpenApiGenTool() {
  const [sample, setSample] = useState(SAMPLE)
  const [path, setPath] = useState('/articles/{id}')
  const [method, setMethod] = useState<'get' | 'post' | 'put' | 'delete'>('get')
  const [title, setTitle] = useState('示例接口')
  const [name, setName] = useState('Article')
  const [version, setVersion] = useState('1.0.0')
  const toast = useToast()

  const parsed = useMemo(() => {
    try {
      return { ok: true as const, value: JSON.parse(sample) }
    } catch (error) {
      return { ok: false as const, error: error instanceof Error ? error.message : 'JSON 解析失败' }
    }
  }, [sample])

  const spec = useMemo(() => {
    if (!parsed.ok) return ''
    const schema = infer(parsed.value)
    const isList = schema.type === 'array'
    const itemSchema = isList ? (schema.items ?? { type: 'object' }) : schema
    const responseKey = name.replace(/[^A-Za-z0-9]/g, '') || 'Example'
    const doc = {
      openapi: '3.0.3',
      info: { title, version, description: '使用 JSON 示例推断生成的骨架，请补全参数与错误响应' },
      paths: {
        [path]: {
          [method]: {
            summary: title,
            parameters: path.includes('{')
              ? [...path.matchAll(/\{(\w+)\}/g)].map(match => ({
                  name: match[1],
                  in: 'path',
                  required: true,
                  schema: { type: 'string' },
                }))
              : [],
            responses: {
              '200': {
                description: '成功',
                content: {
                  'application/json': {
                    schema: isList
                      ? { type: 'array', items: { $ref: `#/components/schemas/${responseKey}` } }
                      : { $ref: `#/components/schemas/${responseKey}` },
                  },
                },
              },
              '400': { description: '请求参数错误' },
              '401': { description: '未认证' },
            },
          },
        },
      },
      components: {
        schemas: {
          [responseKey]: {
            ...itemSchema,
            ...(itemSchema.type === 'object' ? { required: Object.keys(itemSchema.properties ?? {}).slice(0, 1) } : {}),
          },
        },
      },
    }
    return JSON.stringify(doc, null, 2)
  }, [parsed, path, method, title, name, version])

  return (
    <ToolLayout
      title="OpenAPI 骨架生成"
      description="粘贴接口返回的 JSON 示例，自动推断字段类型（含 date-time / email / uri 格式），生成 OpenAPI 3.0 的 paths 与 components 骨架。"
    >
      <Panel title="接口">
        <div className="grid2">
          <Field label="接口名">
            <Input value={title} onChange={setTitle} ariaLabel="接口名" />
          </Field>
          <Field label="Schema 名称">
            <Input value={name} onChange={setName} ariaLabel="Schema 名称" />
          </Field>
          <Field label="路径">
            <Input value={path} onChange={setPath} placeholder="/articles/{id}" ariaLabel="路径" />
          </Field>
          <Field label="方法">
            <Segmented
              value={method}
              onChange={value => setMethod(value as 'get' | 'post' | 'put' | 'delete')}
              options={[
                { value: 'get', label: 'GET' },
                { value: 'post', label: 'POST' },
                { value: 'put', label: 'PUT' },
                { value: 'delete', label: 'DELETE' },
              ]}
            />
          </Field>
          <Field label="版本">
            <Input value={version} onChange={setVersion} ariaLabel="版本" />
          </Field>
        </div>
      </Panel>

      <Panel title="JSON 示例">
        <TextBox value={sample} onChange={setSample} rows={12} />
        {!parsed.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{parsed.error}</div>}
      </Panel>

      <Panel
        title="OpenAPI 3.0"
        action={
          <Button
            disabled={!parsed.ok}
            onClick={() => {
              void copyText(spec)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={spec} rows={24} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>数组按第一个非空元素的类型推断；空数组会生成 `string` 项。</li>
          <li>字段类型只看示例值，`"1"` 与 `1` 会得出 string 与 integer，注意示例要贴近真实。</li>
          <li>required 只放了第一个字段作为示范，真实接口应按业务补全；错误响应也只留了占位。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
