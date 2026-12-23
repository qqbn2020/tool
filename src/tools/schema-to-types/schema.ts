/**
 * JSON Schema → TypeScript 类型 / Zod Schema
 * 覆盖 draft-07 常用子集：type / properties / required / items / enum / const /
 * oneOf / anyOf / allOf / $ref(本地) / additionalProperties / format / 数值与长度约束 / nullable。
 * 只有根类型和 $ref 目标会生成具名声明，嵌套对象一律内联，避免生成一堆没人引用的接口。
 */

export interface SchemaOptions {
  rootName: string
  target: 'ts' | 'zod' | 'both'
  strict: boolean
}

export interface SchemaResult {
  code: string
  warnings: string[]
  stats: { types: number; fields: number; depth: number }
}

type JType =
  | { kind: 'unknown' }
  | { kind: 'never' }
  | { kind: 'null' }
  | { kind: 'string'; format?: string; enumValues?: string[]; pattern?: string; minLength?: number; maxLength?: number }
  | { kind: 'number'; int: boolean; min?: number; max?: number }
  | { kind: 'boolean' }
  | { kind: 'literal'; value: string | number | boolean }
  | { kind: 'array'; item: JType }
  | { kind: 'tuple'; items: JType[] }
  | { kind: 'object'; name: string | null; fields: Field[]; additional?: JType | true; description?: string }
  | { kind: 'union'; options: JType[] }
  | { kind: 'intersect'; options: JType[] }
  | { kind: 'ref'; name: string }

interface Field {
  name: string
  type: JType
  optional: boolean
  description?: string
}

const pascal = (text: string): string => {
  const cleaned = String(text)
    .replace(/[^\w\u4e00-\u9fa5]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
  if (!cleaned) return 'T'
  return /^[A-Za-z_$]/.test(cleaned) ? cleaned : `T${cleaned}`
}

const isObj = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

const FORMAT_ZOD: Record<string, string> = {
  email: '.email()',
  uuid: '.uuid()',
  'date-time': '.datetime()',
  date: '.date()',
  time: '.time()',
  uri: '.url()',
  url: '.url()',
}

const IPV4_SOURCE = /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/.source
const IPV6_SOURCE = /^[0-9a-f]{0,4}(?::[0-9a-f]{0,4}){2,7}$/.source

const IGNORED_ROOT_KEYS = new Set([
  '$schema', '$id', '$ref', '$defs', 'definitions', 'title', 'description', 'type', 'properties', 'required',
  'items', 'enum', 'const', 'oneOf', 'anyOf', 'allOf', 'additionalProperties', 'format', 'minimum', 'maximum',
  'minLength', 'maxLength', 'pattern', 'nullable', 'default', 'examples', '$comment', 'patternProperties',
])

export function jsonSchemaToTypes(input: string, options: SchemaOptions): SchemaResult {
  const warnings: string[] = []
  let root: unknown
  try {
    root = JSON.parse(input)
  } catch (err) {
    throw new Error(`Schema 不是合法 JSON：${err instanceof Error ? err.message : '解析失败'}`)
  }
  if (!isObj(root)) throw new Error('Schema 根节点应该是 JSON 对象（true / false 形式的布尔 Schema 暂不支持）')

  const rootDoc = root
  const named = new Map<string, JType>()
  const pointerNames = new Map<string, string>()
  const usedNames = new Set<string>()
  const stats = { types: 0, fields: 0, depth: 0 }
  const MAX_DEPTH = 64

  const uniqueName = (base: string) => {
    let name = base || 'T'
    let index = 2
    while (usedNames.has(name)) {
      name = `${base}${index}`
      index += 1
    }
    usedNames.add(name)
    return name
  }

  const resolvePointer = (pointer: string): Record<string, unknown> => {
    if (!pointer.startsWith('#')) throw new Error(`只支持文档内引用（#/...），遇到 ${pointer}，请先把外部 Schema 合并进来`)
    const path = pointer.replace(/^#\/?/, '').split('/').filter(Boolean)
    let cursor: unknown = rootDoc
    for (const raw of path) {
      const key = raw.replace(/~1/g, '/').replace(/~0/g, '~')
      if (!isObj(cursor) && !Array.isArray(cursor)) throw new Error(`引用 ${pointer} 无法解析`)
      cursor = (cursor as Record<string, unknown>)[key]
      if (cursor === undefined) throw new Error(`引用 ${pointer} 指向的节点不存在`)
    }
    if (!isObj(cursor)) throw new Error(`引用 ${pointer} 指向的不是 Schema 对象`)
    return cursor
  }

  const refBaseName = (pointer: string): string => {
    const segments = pointer.replace(/^#\/?/, '').split('/').filter(Boolean)
    const last = segments[segments.length - 1] ?? 'T'
    return pascal(last.replace(/~1/g, '/'))
  }

  const mergeAllOf = (parts: JType[], fixed?: string): JType => {
    if (parts.every((part) => part.kind === 'object')) {
      const fields: Field[] = []
      const index = new Map<string, number>()
      parts.forEach((part) => {
        if (part.kind !== 'object') return
        part.fields.forEach((field) => {
          const existing = index.get(field.name)
          if (existing === undefined) {
            index.set(field.name, fields.length)
            fields.push({ ...field })
          } else {
            fields[existing] = { ...fields[existing], optional: fields[existing].optional && field.optional }
          }
        })
      })
      const merged: JType = { kind: 'object', name: fixed ?? null, fields }
      if (fixed) named.set(fixed, merged)
      return merged
    }
    return { kind: 'intersect', options: parts }
  }

  const convert = (schema: unknown, nameHint: string, depth: number, fixedName?: string): JType => {
    if (depth > MAX_DEPTH) throw new Error(`Schema 嵌套超过 ${MAX_DEPTH} 层，可能有无法收敛的递归引用`)
    stats.depth = Math.max(stats.depth, depth)
    if (schema === true) return { kind: 'unknown' }
    if (schema === false) return { kind: 'never' }
    if (!isObj(schema)) {
      warnings.push(`「${nameHint}」处的 Schema 不是对象，已按 unknown 处理`)
      return { kind: 'unknown' }
    }

    if (typeof schema.$ref === 'string') {
      const pointer = schema.$ref
      const target = resolvePointer(pointer)
      const cached = pointerNames.get(pointer)
      if (cached) return { kind: 'ref', name: cached }
      const name = fixedName ?? uniqueName(refBaseName(pointer))
      pointerNames.set(pointer, name)
      named.set(name, { kind: 'unknown' })
      const converted = convert(target, name, depth + 1, name)
      named.set(name, converted)
      return { kind: 'ref', name }
    }

    if (Array.isArray(schema.allOf)) {
      const parts = schema.allOf.map((item, i) => convert(item, `${nameHint}Part${i + 1}`, depth + 1))
      return mergeAllOf(parts, fixedName)
    }

    const variants = Array.isArray(schema.oneOf) ? schema.oneOf : Array.isArray(schema.anyOf) ? schema.anyOf : null
    if (variants) {
      return { kind: 'union', options: variants.map((item, i) => convert(item, `${nameHint}Option${i + 1}`, depth + 1)) }
    }

    if (schema.const !== undefined) {
      const value = schema.const
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return { kind: 'literal', value }
      warnings.push(`「${nameHint}」的 const 不是标量，已按 unknown 处理`)
      return { kind: 'unknown' }
    }

    const declared = schema.type
    const types = Array.isArray(declared)
      ? declared.filter((item): item is string => typeof item === 'string')
      : typeof declared === 'string'
        ? [declared]
        : []

    const buildObject = (): JType => {
      const node: JType = {
        kind: 'object',
        name: fixedName ?? null,
        fields: [],
        description: typeof schema.description === 'string' ? schema.description : undefined,
      }
      if (fixedName) named.set(fixedName, node)
      const required = Array.isArray(schema.required) ? schema.required.filter((item): item is string => typeof item === 'string') : []
      const properties = isObj(schema.properties) ? schema.properties : {}
      const fields: Field[] = []
      Object.entries(properties).forEach(([key, value]) => {
        const child = convert(value, `${nameHint}${pascal(key)}`, depth + 1)
        const propDesc = isObj(value) && typeof value.description === 'string' ? value.description : undefined
        fields.push({ name: key, type: child, optional: !required.includes(key), description: propDesc })
        stats.fields += 1
      })
      node.fields = fields
      if (schema.additionalProperties === true) node.additional = true
      else if (isObj(schema.additionalProperties)) node.additional = convert(schema.additionalProperties, `${nameHint}Value`, depth + 1)
      if (isObj(schema.patternProperties)) warnings.push(`「${nameHint}」使用了 patternProperties，TS 无法表达，已忽略`)
      return node
    }

    const buildSingle = (type: string): JType => {
      if (type === 'null') return { kind: 'null' }
      if (type === 'boolean') return { kind: 'boolean' }
      if (type === 'integer' || type === 'number') {
        return {
          kind: 'number',
          int: type === 'integer',
          min: typeof schema.minimum === 'number' ? schema.minimum : undefined,
          max: typeof schema.maximum === 'number' ? schema.maximum : undefined,
        }
      }
      if (type === 'string') {
        const enumValues =
          Array.isArray(schema.enum) && schema.enum.every((item) => typeof item === 'string') ? (schema.enum as string[]) : undefined
        return {
          kind: 'string',
          format: typeof schema.format === 'string' ? schema.format : undefined,
          enumValues,
          pattern: typeof schema.pattern === 'string' ? schema.pattern : undefined,
          minLength: typeof schema.minLength === 'number' ? schema.minLength : undefined,
          maxLength: typeof schema.maxLength === 'number' ? schema.maxLength : undefined,
        }
      }
      if (type === 'array') {
        if (Array.isArray(schema.items)) {
          const items = schema.items.map((item, i) => convert(item, `${nameHint}Item${i + 1}`, depth + 1))
          if (isObj(schema.additionalItems)) warnings.push(`「${nameHint}」的 additionalItems 已被忽略（TS 元组长度固定）`)
          return { kind: 'tuple', items }
        }
        if (schema.items === undefined) {
          warnings.push(`「${nameHint}」是数组但没有 items，元素按 unknown 处理`)
          return { kind: 'array', item: { kind: 'unknown' } }
        }
        return { kind: 'array', item: convert(schema.items, `${nameHint}Item`, depth + 1) }
      }
      if (type === 'object' || schema.properties !== undefined || schema.additionalProperties !== undefined) return buildObject()
      warnings.push(`「${nameHint}」的 type=${type} 不是常见类型，已按 unknown 处理`)
      return { kind: 'unknown' }
    }

    let node: JType
    if (types.length === 0) {
      const enumValues = schema.enum
      if (Array.isArray(enumValues) && enumValues.length) {
        const literals: JType[] = enumValues
          .filter((value): value is string | number | boolean => ['string', 'number', 'boolean'].includes(typeof value))
          .map((value) => ({ kind: 'literal', value }))
        node = literals.length ? { kind: 'union', options: literals } : { kind: 'unknown' }
      } else if (
        typeof schema.description === 'string' &&
        Object.keys(schema).every((key) => ['$schema', '$id', 'title', 'description', 'default', 'examples', '$comment'].includes(key))
      ) {
        warnings.push(`「${nameHint}」是纯描述节点，没有 type，已按 unknown 处理`)
        node = { kind: 'unknown' }
      } else {
        node = buildObject()
      }
    } else if (types.length === 1) {
      node = buildSingle(types[0])
    } else {
      node = { kind: 'union', options: types.map((type) => buildSingle(type)) }
    }

    if (schema.nullable === true) node = { kind: 'union', options: [node, { kind: 'null' }] }
    return node
  }

  const rootBase = uniqueName(pascal(options.rootName || 'Root'))
  const isObjectRoot = rootDoc.type === 'object' || rootDoc.properties !== undefined || typeof rootDoc.$ref === 'string'
  const rootType = convert(rootDoc, rootBase, 0, isObjectRoot ? rootBase : undefined)
  if (rootDoc.$schema && typeof rootDoc.$schema === 'string' && !/draft-0?7|2020-12|2019-09/.test(rootDoc.$schema)) {
    warnings.push(`$schema 声明为 ${rootDoc.$schema}，本工具按 draft-07 子集处理，可能有个别关键字未覆盖`)
  }
  Object.keys(rootDoc).forEach((key) => {
    if (!IGNORED_ROOT_KEYS.has(key)) warnings.push(`根节点关键字「${key}」未处理`)
  })

  const nodeNameOf = (type: JType): string | null => (type.kind === 'object' ? type.name : null)

  const collectRefs = (type: JType, into: Set<string>): Set<string> => {
    switch (type.kind) {
      case 'ref':
        into.add(type.name)
        break
      case 'array':
        collectRefs(type.item, into)
        break
      case 'tuple':
        type.items.forEach((item) => collectRefs(item, into))
        break
      case 'object':
        type.fields.forEach((field) => collectRefs(field.type, into))
        if (type.additional && type.additional !== true) collectRefs(type.additional, into)
        break
      case 'union':
      case 'intersect':
        type.options.forEach((item) => collectRefs(item, into))
        break
      default:
        break
    }
    return into
  }

  const order: JType[] = []
  const state = new Map<string, 'visiting' | 'done'>()
  const lazyRefs = new Set<string>()
  const visit = (type: JType) => {
    const name = nodeNameOf(type)
    if (!name) return
    const current = state.get(name)
    if (current === 'done') return
    if (current === 'visiting') {
      lazyRefs.add(name)
      return
    }
    state.set(name, 'visiting')
    collectRefs(type, new Set<string>()).forEach((ref) => {
      if (ref === name) {
        lazyRefs.add(name)
        return
      }
      const target = named.get(ref)
      if (target) visit(target)
    })
    state.set(name, 'done')
    order.push(type)
  }
  named.forEach((type) => visit(type))

  const renderTs = (type: JType, indent = 0): string => {
    switch (type.kind) {
      case 'unknown':
        return 'unknown'
      case 'never':
        return 'never'
      case 'null':
        return 'null'
      case 'boolean':
        return 'boolean'
      case 'number':
        return 'number'
      case 'string':
        if (type.enumValues && type.enumValues.length) return type.enumValues.map((value) => `'${value.replace(/'/g, "\\'")}'`).join(' | ')
        return 'string'
      case 'literal':
        return typeof type.value === 'string' ? `'${type.value.replace(/'/g, "\\'")}'` : String(type.value)
      case 'ref':
        return type.name
      case 'array': {
        const inner = renderTs(type.item, indent)
        return `${type.item.kind === 'union' || type.item.kind === 'intersect' ? `(${inner})` : inner}[]`
      }
      case 'tuple':
        return `[${type.items.map((item) => renderTs(item, indent)).join(', ')}]`
      case 'union':
        return type.options.map((item) => renderTs(item, indent)).join(' | ')
      case 'intersect':
        return type.options
          .map((item) => {
            const inner = renderTs(item, indent)
            return item.kind === 'union' ? `(${inner})` : inner
          })
          .join(' & ')
      case 'object': {
        const pad = '  '.repeat(indent + 1)
        const lines = type.fields.map((field) => {
          const doc = field.description ? `${pad}/** ${field.description.replace(/\*\//g, '*\\/')} */\n` : ''
          const key = /^[A-Za-z_$][\w$]*$/.test(field.name) ? field.name : `'${field.name}'`
          return `${doc}${pad}${key}${field.optional ? '?' : ''}: ${renderTs(field.type, indent + 1)}`
        })
        if (type.additional && type.additional !== true) lines.push(`${pad}[key: string]: ${renderTs(type.additional, indent + 1)}`)
        if (type.additional === true) lines.push(`${pad}[key: string]: unknown`)
        return `{\n${lines.join('\n')}\n${'  '.repeat(indent)}}`
      }
      default:
        return 'unknown'
    }
  }

  const renderZod = (type: JType, indent = 0): string => {
    switch (type.kind) {
      case 'unknown':
        return 'z.unknown()'
      case 'never':
        return 'z.never()'
      case 'null':
        return 'z.null()'
      case 'boolean':
        return 'z.boolean()'
      case 'literal':
        return typeof type.value === 'string' ? `z.literal('${type.value.replace(/'/g, "\\'")}')` : `z.literal(${String(type.value)})`
      case 'number': {
        let code = type.int ? 'z.number().int()' : 'z.number()'
        if (typeof type.min === 'number') code += `.min(${type.min})`
        if (typeof type.max === 'number') code += `.max(${type.max})`
        return code
      }
      case 'string': {
        if (type.enumValues && type.enumValues.length) {
          return `z.enum([${type.enumValues.map((value) => `'${value.replace(/'/g, "\\'")}'`).join(', ')}])`
        }
        let code = 'z.string()'
        if (type.format && FORMAT_ZOD[type.format]) code += FORMAT_ZOD[type.format]
        else if (type.format === 'ipv4') code += `.regex(/${IPV4_SOURCE}/)`
        else if (type.format === 'ipv6') code += `.regex(/${IPV6_SOURCE}/i)`
        else if (type.format) warnings.push(`format「${type.format}」没有对应的 zod 校验，已只校验字符串`)
        if (typeof type.minLength === 'number') code += `.min(${type.minLength})`
        if (typeof type.maxLength === 'number') code += `.max(${type.maxLength})`
        if (type.pattern) {
          try {
            new RegExp(type.pattern)
            code += `.regex(/${type.pattern.replace(/\//g, '\\/')}/)`
          } catch {
            warnings.push(`pattern「${type.pattern}」不是合法正则，已忽略`)
          }
        }
        return code
      }
      case 'ref':
        return lazyRefs.has(type.name) ? `z.lazy(() => ${type.name})` : type.name
      case 'array':
        return `z.array(${renderZod(type.item, indent)})`
      case 'tuple':
        return `z.tuple([${type.items.map((item) => renderZod(item, indent)).join(', ')}])`
      case 'union': {
        const nullOption = type.options.find((item) => item.kind === 'null')
        const rest = type.options.filter((item) => item.kind !== 'null')
        if (nullOption && rest.length === 1) return `${renderZod(rest[0], indent)}.nullable()`
        if (type.options.every((item) => item.kind === 'literal' && typeof item.value === 'string')) {
          const values = type.options.map((item) => (item.kind === 'literal' ? String(item.value).replace(/'/g, "\\'") : ''))
          return `z.enum([${values.map((value) => `'${value}'`).join(', ')}])`
        }
        return `z.union([${type.options.map((item) => renderZod(item, indent)).join(', ')}])`
      }
      case 'intersect':
        return type.options.map((item) => renderZod(item, indent)).join('.and(') + ')'.repeat(Math.max(0, type.options.length - 1))
      case 'object': {
        const pad = '  '.repeat(indent + 1)
        const lines = type.fields.map((field) => {
          const key = /^[A-Za-z_$][\w$]*$/.test(field.name) ? field.name : `'${field.name}'`
          return `${pad}${key}: ${renderZod(field.type, indent + 1)}${field.optional ? '.optional()' : ''},`
        })
        if (type.additional && type.additional !== true && type.name) {
          warnings.push(`类型 ${type.name} 有动态键（additionalProperties），zod 侧未生成 catchall，需要请自行补 .catchall()`)
        }
        return `z.object({\n${lines.join('\n')}\n${'  '.repeat(indent)}})${options.strict ? '.strict()' : ''}`
      }
      default:
        return 'z.unknown()'
    }
  }

  const tsBlocks: string[] = []
  const zodBlocks: string[] = []

  const declare = (type: JType, name: string) => {
    stats.types += 1
    if (type.kind === 'object') {
      const doc = type.description ? `/** ${type.description.replace(/\*\//g, '*\\/')} */\n` : ''
      const fields = type.fields
        .map((field) => {
          const fieldDoc = field.description ? `  /** ${field.description.replace(/\*\//g, '*\\/')} */\n` : ''
          const key = /^[A-Za-z_$][\w$]*$/.test(field.name) ? field.name : `'${field.name}'`
          return `${fieldDoc}  ${key}${field.optional ? '?' : ''}: ${renderTs(field.type, 1)}`
        })
        .join('\n')
      const extra = type.additional === true ? `${type.fields.length ? '\n' : ''}  [key: string]: unknown` : ''
      const inner = fields || extra ? `\n${fields}${extra}\n` : ''
      tsBlocks.push(`${doc}export interface ${name} {${inner}}`)
    } else {
      tsBlocks.push(`export type ${name} = ${renderTs(type)}`)
    }
    if (lazyRefs.has(name)) {
      // 递归 Schema 需要显式标注类型，否则 z.lazy 会让 TS 推断成 any
      const annotation = options.target === 'zod' ? 'z.ZodType<unknown>' : `z.ZodType<${name}>`
      zodBlocks.push(`export const ${name}: ${annotation} = ${renderZod(type)}`)
      return
    }
    zodBlocks.push(`export const ${name} = ${renderZod(type)}`)
  }

  order.forEach((type) => {
    const name = nodeNameOf(type)
    if (name) declare(type, name)
  })

  if (rootType.kind === 'ref') {
    stats.types += 1
    tsBlocks.push(`export type ${rootBase} = ${rootType.name}`)
    zodBlocks.push(`export const ${rootBase} = ${rootType.name}`)
  } else if (!nodeNameOf(rootType)) {
    declare(rootType, rootBase)
  }

  // target=both 时已经导出 interface，再导出 z.infer 会与 interface 同名冲突
  const typeLines = options.target === 'zod'
    ? zodBlocks
        .map((line) => {
          const match = line.match(/^export const (\w+) = /)
          return match ? `export type ${match[1]} = z.infer<typeof ${match[1]}>` : ''
        })
        .filter(Boolean)
    : []

  const parts: string[] = []
  if (options.target === 'ts' || options.target === 'both') parts.push(tsBlocks.join('\n\n'))
  if (options.target === 'zod' || options.target === 'both') {
    parts.push([`import { z } from 'zod'`, '', zodBlocks.join('\n\n'), '', typeLines.join('\n')].filter((part) => part !== '').join('\n'))
  }
  if (!parts.length) throw new Error('请选择输出目标')

  return {
    code: parts.join('\n\n// ---------- 下面是 Zod 版本 ----------\n\n'),
    warnings: [...new Set(warnings)],
    stats,
  }
}
