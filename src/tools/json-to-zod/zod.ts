/**
 * JSON → Zod schema 代码生成：
 * 支持多份样本按「数组元素合并」推断可选字段与联合类型，
 * 自动识别 email / uuid / datetime / date / url / ip，嵌套对象生成具名常量（后序声明，保证引用顺序正确）。
 */

export interface ZodOptions {
  rootName: string
  strict: boolean
  detectFormats: boolean
  withTypes: boolean
}

export interface ZodResult {
  code: string
  warnings: string[]
  stats: { objects: number; arrays: number; fields: number; depth: number }
}

type Format = 'email' | 'uuid' | 'datetime' | 'date' | 'url' | 'ipv4' | 'ipv6' | 'none'

interface Field {
  node: Node
  optional: boolean
}

type Node =
  | { kind: 'unknown' }
  | { kind: 'null' }
  | { kind: 'string'; format: Format }
  | { kind: 'number'; int: boolean }
  | { kind: 'boolean' }
  | { kind: 'array'; item: Node }
  | { kind: 'object'; fields: Map<string, Field> }
  | { kind: 'union'; options: Node[] }

// 输出到生成代码里的正则源码（不依赖 zod 版本，v3/v4 都能跑）
const IPV4_SOURCE = /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/.source
const IPV6_SOURCE = /^[0-9a-f]{0,4}(?::[0-9a-f]{0,4}){2,7}$/.source
const IPV6_SHAPE = /^[0-9a-f]{0,4}(?::[0-9a-f]{0,4}){2,7}$/i

const detectFormat = (value: string): Format => {
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return 'email'
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) return 'uuid'
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})?$/.test(value)) return 'datetime'
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'date'
  if (/^https?:\/\/[^\s]+$/.test(value)) return 'url'
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(value)) return 'ipv4'
  // 避免把 12:30:45 这类时间误判成 IPv6：要求出现 :: 、完整 8 段或含 a-f
  if (IPV6_SHAPE.test(value) && (value.includes('::') || value.split(':').length === 8 || /[a-f]/i.test(value))) return 'ipv6'
  return 'none'
}

function unionOf(a: Node, b: Node): Node {
  const list = a.kind === 'union' ? [...a.options] : [a]
  const incoming = b.kind === 'union' ? b.options : [b]
  incoming.forEach((option) => {
    const index = list.findIndex((item) => item.kind === option.kind)
    if (index === -1) list.push(option)
    else list[index] = merge(list[index], option)
  })
  return { kind: 'union', options: list }
}

function merge(a: Node, b: Node): Node {
  if (a.kind === 'unknown') return b
  if (b.kind === 'unknown') return a
  if (a.kind !== b.kind) return unionOf(a, b)

  if (a.kind === 'string' && b.kind === 'string') {
    return { kind: 'string', format: a.format === b.format ? a.format : 'none' }
  }
  if (a.kind === 'number' && b.kind === 'number') return { kind: 'number', int: a.int && b.int }
  if (a.kind === 'array' && b.kind === 'array') return { kind: 'array', item: merge(a.item, b.item) }

  if (a.kind === 'object' && b.kind === 'object') {
    const fields = new Map<string, Field>()
    a.fields.forEach((field, key) => {
      const other = b.fields.get(key)
      if (other) fields.set(key, { node: merge(field.node, other.node), optional: field.optional || other.optional })
      else fields.set(key, { node: field.node, optional: true })
    })
    b.fields.forEach((field, key) => {
      if (!a.fields.has(key)) fields.set(key, { node: field.node, optional: true })
    })
    return { kind: 'object', fields }
  }

  if (a.kind === 'union') return unionOf(a, b)
  // 同类标量（null / boolean）合并后仍是自身，避免与 unionOf 互相递归
  if (a.kind === b.kind) return a
  return unionOf(a, b)
}

const infer = (value: unknown, detectFormats: boolean): Node => {
  if (value === null || value === undefined) return { kind: 'null' }
  if (typeof value === 'string') return { kind: 'string', format: detectFormats ? detectFormat(value) : 'none' }
  if (typeof value === 'number') return { kind: 'number', int: Number.isInteger(value) }
  if (typeof value === 'boolean') return { kind: 'boolean' }
  if (Array.isArray(value)) {
    if (!value.length) return { kind: 'array', item: { kind: 'unknown' } }
    return { kind: 'array', item: value.map((item) => infer(item, detectFormats)).reduce(merge) }
  }
  if (typeof value === 'object') {
    const fields = new Map<string, Field>()
    Object.entries(value as Record<string, unknown>).forEach(([key, item]) => {
      fields.set(key, { node: infer(item, detectFormats), optional: false })
    })
    return { kind: 'object', fields }
  }
  return { kind: 'unknown' }
}

const QUOTED_KEY = (key: string) => (/^[A-Za-z_$][\w$]*$/.test(key) ? key : `'${key.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`)

export const pascalName = (text: string) => {
  const cleaned = text
    .replace(/[^\w\u4e00-\u9fa5]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
  if (!cleaned) return 'Schema'
  return /^[A-Za-z_$]/.test(cleaned) ? cleaned : `T${cleaned}`
}

const scalarCode = (node: Node): string => {
  switch (node.kind) {
    case 'null':
      return 'z.null()'
    case 'string': {
      switch (node.format) {
        case 'email':
          return 'z.string().email()'
        case 'uuid':
          return 'z.string().uuid()'
        case 'datetime':
          return 'z.string().datetime()'
        case 'date':
          return 'z.string().date()'
        case 'url':
          return 'z.string().url()'
        case 'ipv4':
          return `z.string().regex(/${IPV4_SOURCE}/)`
        case 'ipv6':
          return `z.string().regex(/${IPV6_SOURCE}/i)`
        default:
          return 'z.string()'
      }
    }
    case 'number':
      return node.int ? 'z.number().int()' : 'z.number()'
    case 'boolean':
      return 'z.boolean()'
    default:
      return 'z.unknown()'
  }
}

export function generateZod(samples: unknown, options: ZodOptions): ZodResult {
  const warnings: string[] = []
  const declarations: string[] = []
  const usedNames = new Set<string>()
  const stats = { objects: 0, arrays: 0, fields: 0, depth: 0 }
  const isStrict = options.strict

  const uniqueName = (base: string) => {
    let name = base || 'Schema'
    let index = 2
    while (usedNames.has(name)) {
      name = `${base}${index}`
      index += 1
    }
    usedNames.add(name)
    return name
  }

  /** 返回表达式；对象会生成具名常量并返回常量名 */
  const emit = (node: Node, nameHint: string, depth: number, fixedName?: string): string => {
    stats.depth = Math.max(stats.depth, depth)

    if (node.kind === 'array') {
      stats.arrays += 1
      const item = emit(node.item, `${nameHint}Item`, depth + 1)
      return `z.array(${item})`
    }

    if (node.kind === 'union') {
      const nullOption = node.options.find((option) => option.kind === 'null')
      const rest = node.options.filter((option) => option.kind !== 'null')
      if (nullOption && rest.length === 1) return `${emit(rest[0], nameHint, depth)}.nullable()`
      if (nullOption && rest.length === 0) return 'z.null()'
      const parts = node.options.map((option, index) => emit(option, `${nameHint}${index > 0 ? index + 1 : ''}`, depth + 1))
      return `z.union([${parts.join(', ')}])`
    }

    if (node.kind !== 'object') return scalarCode(node)

    stats.objects += 1
    const name = fixedName ?? uniqueName(pascalName(nameHint))
    const lines: string[] = []
    node.fields.forEach((field, key) => {
      stats.fields += 1
      const childHint = `${name}${pascalName(key)}`
      let expression = emit(field.node, childHint, depth + 1)
      if (field.node.kind === 'unknown') {
        warnings.push(`字段「${key}」推断不出具体类型（样本为空数组或空对象），已生成 z.unknown()`)
      }
      if (field.optional) expression = `${expression}.optional()`
      lines.push(`  ${QUOTED_KEY(key)}: ${expression},`)
    })

    const strict = isStrict ? '.strict()' : ''
    const body = lines.length ? `z.object({\n${lines.join('\n')}\n})${strict}` : `z.object({})${strict}`
    declarations.push(`const ${name} = ${body}\n`)
    return name
  }

  const rawNode = infer(samples, options.detectFormats)
  // 顶层是数组时按「多份样本合并」理解，输出单个元素的 Schema（更符合接口返回数组的用法）
  const rootNode = rawNode.kind === 'array' ? rawNode.item : rawNode
  if (rawNode.kind === 'array' && rootNode.kind !== 'unknown') {
    warnings.push('输入是数组，已把数组内各元素合并成「单个元素」的 Schema；需要 z.array(...) 时外层自己包一层即可')
  }
  if (rootNode.kind === 'unknown' || rootNode.kind === 'null') {
    warnings.push('样本是 null 或空值，只能生成 z.unknown()，建议提供带数据的样本')
  }
  if (rootNode.kind === 'array' && rootNode.item.kind === 'unknown') {
    warnings.push('样本是空数组，无法推断元素类型，已生成 z.array(z.unknown())')
  }

  const rootName = uniqueName(pascalName(options.rootName || 'Schema'))
  const rootExpression = emit(rootNode, rootName, 0, rootName)
  if (rootExpression !== rootName) declarations.push(`const ${rootName} = ${rootExpression}\n`)
  // 根 Schema 需要导出，用户才能 import 使用
  const exported = declarations.map((line) => line.replace(new RegExp(`^const ${rootName} = `), `export const ${rootName} = `))

  const types = options.withTypes
    ? exported
        .map((line) => {
          const match = line.match(/^(?:export )?const (\w+) = /)
          return match ? `export type ${match[1]} = z.infer<typeof ${match[1]}>` : ''
        })
        .filter(Boolean)
        .join('\n')
    : ''

  const code = [`import { z } from 'zod'`, '', exported.join('\n').trimEnd(), '', types, '']
    .filter((part) => part !== '')
    .join('\n')

  return { code: code.replace(/\n{3,}/g, '\n\n'), warnings: [...new Set(warnings)], stats }
}
