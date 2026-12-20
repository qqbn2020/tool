import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './json-to-class.module.css'

type Lang = 'php' | 'java' | 'go'

interface PrimNode {
  kind: 'string' | 'int' | 'float' | 'bool' | 'unknown'
}

interface ArrayNode {
  kind: 'array'
  item: Node
}

interface ObjectNode {
  kind: 'object'
  name: string
  fields: { key: string; node: Node }[]
}

type Node = PrimNode | ArrayNode | ObjectNode

interface Ctx {
  objects: ObjectNode[]
  used: Set<string>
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

function camelCase(input: string): string {
  const name = pascalCase(input)
  return name.charAt(0).toLowerCase() + name.slice(1)
}

function uniqueName(base: string, used: Set<string>): string {
  if (!used.has(base)) return base
  let index = 2
  while (used.has(`${base}${index}`)) index++
  return `${base}${index}`
}

function mergeNodes(a: Node, b: Node): Node {
  if (a.kind === b.kind) {
    if (a.kind === 'array' && b.kind === 'array') {
      return { kind: 'array', item: mergeNodes(a.item, b.item) }
    }
    if (a.kind === 'object' && b.kind === 'object') {
      const fields = [...a.fields]
      for (const field of b.fields) {
        const existing = fields.find((item) => item.key === field.key)
        if (existing) existing.node = mergeNodes(existing.node, field.node)
        else fields.push({ ...field })
      }
      return { kind: 'object', name: a.name, fields }
    }
    return a
  }
  if (a.kind === 'unknown') return b
  if (b.kind === 'unknown') return a
  if ((a.kind === 'int' && b.kind === 'float') || (a.kind === 'float' && b.kind === 'int')) {
    return { kind: 'float' }
  }
  if (a.kind === 'array' && b.kind === 'array') {
    return { kind: 'array', item: mergeNodes(a.item, b.item) }
  }
  return { kind: 'unknown' }
}

function infer(value: unknown, hint: string, ctx: Ctx): Node {
  if (value === null || value === undefined) return { kind: 'unknown' }
  if (Array.isArray(value)) {
    if (value.length === 0) return { kind: 'array', item: { kind: 'unknown' } }
    const merged = value.map((entry) => infer(entry, hint, ctx)).reduce(mergeNodes)
    return { kind: 'array', item: merged }
  }
  switch (typeof value) {
    case 'string':
      return { kind: 'string' }
    case 'boolean':
      return { kind: 'bool' }
    case 'number':
      return Number.isInteger(value) ? { kind: 'int' } : { kind: 'float' }
    case 'object': {
      const name = uniqueName(pascalCase(hint), ctx.used)
      ctx.used.add(name)
      const node: ObjectNode = { kind: 'object', name, fields: [] }
      ctx.objects.push(node)
      for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
        node.fields.push({ key, node: infer(entry, key, ctx) })
      }
      return node
    }
    default:
      return { kind: 'unknown' }
  }
}

function phpType(node: Node): string {
  switch (node.kind) {
    case 'string':
      return '?string'
    case 'int':
      return '?int'
    case 'float':
      return '?float'
    case 'bool':
      return '?bool'
    case 'array':
      return 'array'
    case 'object':
      return `?${node.name}`
    default:
      return 'mixed'
  }
}

function renderPhp(objects: ObjectNode[]): string {
  const blocks = objects.map((object) => {
    const lines = object.fields.map(({ key, node }) => {
      const property = camelCase(key)
      const comment = property !== key ? ` // json: ${key}` : ''
      if (node.kind === 'array') {
        const itemType = phpType(node.item).replace('?', '')
        return `    /** @var ${itemType}[] */\n    public array $${property} = [];${comment}`
      }
      return `    public ${phpType(node)} $${property} = null;${comment}`
    })
    return `class ${object.name}\n{\n${lines.join('\n')}\n}`
  })
  return `<?php\n\ndeclare(strict_types=1);\n\n${blocks.join('\n\n')}\n`
}

function javaType(node: Node): string {
  switch (node.kind) {
    case 'string':
      return 'String'
    case 'int':
      return 'Long'
    case 'float':
      return 'Double'
    case 'bool':
      return 'Boolean'
    case 'array':
      return `List<${node.item.kind === 'unknown' ? 'Object' : javaType(node.item)}>`
    case 'object':
      return node.name
    default:
      return 'Object'
  }
}

function renderJava(objects: ObjectNode[]): string {
  const usesList = objects.some((object) => object.fields.some(({ node }) => node.kind === 'array'))
  const blocks = objects.map((object) => {
    const lines = object.fields.map(({ key, node }) => {
      const field = camelCase(key)
      const comment = field !== key ? ` // json: ${key}` : ''
      return `    private ${javaType(node)} ${field};${comment}`
    })
    return `public class ${object.name} {\n${lines.join('\n')}\n}`
  })
  const imports = usesList ? 'import java.util.List;\n\n' : ''
  return `${imports}${blocks.join('\n\n')}\n`
}

function goType(node: Node): string {
  switch (node.kind) {
    case 'string':
      return 'string'
    case 'int':
      return 'int64'
    case 'float':
      return 'float64'
    case 'bool':
      return 'bool'
    case 'array':
      return `[]${node.item.kind === 'unknown' ? 'interface{}' : goType(node.item)}`
    case 'object':
      return `*${node.name}`
    default:
      return 'interface{}'
  }
}

function goFieldName(key: string, used: Set<string>): string {
  let name = pascalCase(key)
  if (used.has(name)) name = uniqueName(name, used)
  used.add(name)
  return name
}

function renderGo(objects: ObjectNode[]): string {
  const blocks = objects.map((object) => {
    const used = new Set<string>()
    const rows = object.fields.map(({ key, node }) => ({
      name: goFieldName(key, used),
      type: goType(node),
      tag: `\`json:"${key}"\``,
    }))
    const nameWidth = Math.max(...rows.map((row) => row.name.length), 0)
    const typeWidth = Math.max(...rows.map((row) => row.type.length), 0)
    const lines = rows.map(
      (row) => `\t${row.name.padEnd(nameWidth + 2)}${row.type.padEnd(typeWidth + 2)}${row.tag}`,
    )
    return `type ${object.name} struct {\n${lines.join('\n')}\n}`
  })
  return `${blocks.join('\n\n')}\n`
}

function generate(source: string, rootName: string, lang: Lang): string {
  const parsed: unknown = JSON.parse(source)
  const ctx: Ctx = { objects: [], used: new Set() }
  const root = pascalCase(rootName) || 'Root'

  let prefix = ''
  if (Array.isArray(parsed)) {
    const node = infer(parsed, `${root}Item`, ctx)
    const itemName = node.kind === 'array' ? phpType(node.item).replace('?', '') : 'mixed'
    prefix = `// 根节点为数组，元素类型：${itemName}\n\n`
  } else if (parsed && typeof parsed === 'object') {
    infer(parsed, root, ctx)
  } else {
    return '根节点不是对象或数组，无法生成实体类'
  }

  if (ctx.objects.length === 0) return '没有可生成的字段'

  switch (lang) {
    case 'java':
      return prefix + renderJava(ctx.objects)
    case 'go':
      return prefix + renderGo(ctx.objects)
    default:
      return prefix + renderPhp(ctx.objects)
  }
}

const SAMPLE = `{
  "id": 1024,
  "user_name": "qqbn",
  "balance": 19.9,
  "active": true,
  "tags": ["tool", "web"],
  "owner": { "name": "qqbn", "email": "hi@example.com" },
  "items": [{ "sku": "A-1", "price": 19.9, "stock": 3 }]
}`

const HINT: Record<Lang, string> = {
  php: 'PHP 8 类：属性带可空类型，数组字段用 @var 注释标注泛型',
  java: 'Java 类：数字统一用 Long / Double，数组用 List<T>',
  go: 'Go 结构体：字段名导出驼峰，带 json tag 并左对齐',
}

export default function JsonToClassTool() {
  const [input, setInput] = useState('')
  const [rootName, setRootName] = useState('Root')
  const [lang, setLang] = useState<Lang>('php')
  const toast = useToast()

  const { output, error } = useMemo(() => {
    if (!input.trim()) return { output: '', error: '' }
    try {
      return { output: generate(input, rootName, lang), error: '' }
    } catch (err) {
      return { output: '', error: err instanceof Error ? err.message : 'JSON 解析失败' }
    }
  }, [input, rootName, lang])

  return (
    <ToolLayout title="JSON 转实体类" description="把接口返回的 JSON 样例贴进来，直接生成可用的 PHP / Java / Go 实体类">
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
          <Field label="根类名">
            <Input value={rootName} onChange={setRootName} placeholder="Root" ariaLabel="根类名" style={{ width: 150 }} />
          </Field>
          <Field label="目标语言">
            <Segmented
              value={lang}
              onChange={setLang}
              options={[
                { value: 'php', label: 'PHP' },
                { value: 'java', label: 'Java' },
                { value: 'go', label: 'Go' },
              ]}
            />
          </Field>
        </div>
        <p className={styles.hint}>{HINT[lang]}</p>
        {error && <div className={styles.error}>✗ {error}</div>}
      </Panel>

      <Panel
        title="生成结果"
        action={
          <Button
            disabled={!output}
            onClick={async () => {
              if (await copyText(output)) toast('已复制实体类代码', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={output} rows={18} placeholder="生成的实体类会显示在这里…" />
      </Panel>
    </ToolLayout>
  )
}
