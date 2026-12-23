/**
 * Avro schema ⇄ JSON Schema / TypeScript
 * Avro 的 union 用 ["null", T] 表示可空，JSON Schema 用 anyOf/type: ["null", …]，
 * 这里按这些约定做双向映射，并明确标注不可逆的地方。
 */

export type AvroMode = 'avro-to-ts' | 'avro-to-json' | 'json-to-avro'

export interface AvroOptions {
  mode: AvroMode
  /** Avro record 的 namespace */
  namespace: string
}

export interface AvroResult {
  code: string
  warnings: string[]
  stats: { records: number; enums: number; fields: number }
}

const isObj = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const pascal = (raw: string): string =>
  raw
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('') || 'Anonymous'

const AVRO_PRIMITIVES: Record<string, string> = {
  null: 'null',
  boolean: 'boolean',
  int: 'number',
  long: 'number',
  float: 'number',
  double: 'number',
  bytes: 'string',
  string: 'string',
}

interface AvroStats {
  records: number
  enums: number
  fields: number
}

/** Avro → TS 类型文本；named 类型收集到 declared 里 */
function avroTs(node: unknown, declared: Map<string, string>, warnings: string[], stats: AvroStats, depth = 0): string {
  if (depth > 30) {
    warnings.push('嵌套超过 30 层，已按 unknown 截断')
    return 'unknown'
  }
  if (typeof node === 'string') {
    if (AVRO_PRIMITIVES[node]) return AVRO_PRIMITIVES[node]
    if (declared.has(node)) return node
    warnings.push('引用了未定义的 Avro 类型「' + node + '」，已按 unknown 处理')
    return 'unknown'
  }
  if (Array.isArray(node)) {
    // union：null + 单类型 → 可空
    const nonNull = node.filter((item) => item !== 'null')
    const hasNull = node.length !== nonNull.length
    if (nonNull.length === 1) {
      const inner = avroTs(nonNull[0], declared, warnings, stats, depth + 1)
      return hasNull ? inner + ' | null' : inner
    }
    const parts = nonNull.map((item) => avroTs(item, declared, warnings, stats, depth + 1))
    if (hasNull) parts.push('null')
    return parts.join(' | ')
  }
  if (!isObj(node)) return 'unknown'
  const type = node.type
  if (typeof type === 'string' && type === 'array') {
    const inner = avroTs(node.items, declared, warnings, stats, depth + 1)
    return /[|&]/.test(inner) ? '(' + inner + ')[]' : inner + '[]'
  }
  if (typeof type === 'string' && type === 'map') {
    return 'Record<string, ' + avroTs(node.values, declared, warnings, stats, depth + 1) + '>'
  }
  if (typeof type === 'string' && type === 'enum') {
    const name = pascal(String(node.name ?? 'Enum'))
    const symbols = Array.isArray(node.symbols) ? node.symbols.map((item) => JSON.stringify(String(item))) : []
    if (!declared.has(name)) {
      declared.set(name, 'export type ' + name + ' = ' + (symbols.join(' | ') || 'never'))
      stats.enums += 1
    }
    return name
  }
  if (typeof type === 'string' && type === 'fixed') {
    warnings.push('fixed 类型没有 TS 等价物，已按 string 处理')
    return 'string'
  }
  if (typeof type === 'string' && type === 'record') {
    const name = pascal(String(node.name ?? 'Record'))
    if (declared.has(name)) return name
    declared.set(name, '')
    stats.records += 1
    const fields = Array.isArray(node.fields) ? node.fields : []
    const lines = fields.map((field) => {
      if (!isObj(field)) return ''
      const fieldName = String(field.name ?? 'field')
      stats.fields += 1
      // Avro 的字段在编码里一定存在，"可空"只体现在 union 里的 null
      const safe = /^[A-Za-z_$][\w$]*$/.test(fieldName) ? fieldName : JSON.stringify(fieldName)
      const fieldType = avroTs(field.type, declared, warnings, stats, depth + 1)
      return '  ' + safe + ': ' + fieldType
    })
    const doc = typeof node.doc === 'string' ? '/** ' + node.doc.replace(/\*\//g, '*') + ' */\n' : ''
    declared.set(name, doc + 'export interface ' + name + ' ' + '{\n' + lines.filter(Boolean).join('\n') + '\n}')
    return name
  }
  if (typeof type === 'string' && AVRO_PRIMITIVES[type]) {
    if (typeof node.logicalType === 'string') {
      if (node.logicalType === 'timestamp-millis' || node.logicalType === 'timestamp-micros') return 'Date'
      if (node.logicalType === 'date') return 'string'
    }
    return AVRO_PRIMITIVES[type]
  }
  if (type === undefined && node.logicalType === 'decimal') {
    warnings.push('decimal 逻辑类型已按 number 处理，注意精度损失')
    return 'number'
  }
  // 嵌套对象写法（type 是对象）
  return avroTs(type, declared, warnings, stats, depth + 1)
}

/** Avro → JSON Schema */
function avroJson(node: unknown, warnings: string[], depth = 0): unknown {
  if (depth > 30) {
    warnings.push('嵌套超过 30 层，已截断')
    return {}
  }
  if (typeof node === 'string') {
    if (node === 'null') return { type: 'null' }
    if (node === 'boolean') return { type: 'boolean' }
    if (node === 'int' || node === 'long') return { type: 'integer' }
    if (node === 'float' || node === 'double') return { type: 'number' }
    if (node === 'bytes') return { type: 'string', contentEncoding: 'base64' }
    if (node === 'string') return { type: 'string' }
    return { $ref: '#/definitions/' + node }
  }
  if (Array.isArray(node)) {
    return { anyOf: node.map((item) => avroJson(item, warnings, depth + 1)) }
  }
  if (!isObj(node)) return {}
  const type = node.type
  if (type === 'array') return { type: 'array', items: avroJson(node.items, warnings, depth + 1) }
  if (type === 'map') return { type: 'object', additionalProperties: avroJson(node.values, warnings, depth + 1) }
  if (type === 'enum') return { type: 'string', enum: Array.isArray(node.symbols) ? node.symbols : [] }
  if (type === 'fixed') return { type: 'string', minLength: typeof node.size === 'number' ? node.size : undefined, maxLength: typeof node.size === 'number' ? node.size : undefined }
  if (type === 'record') {
    const properties: Record<string, unknown> = {}
    const required: string[] = []
    const fields = Array.isArray(node.fields) ? node.fields : []
    fields.forEach((field) => {
      if (!isObj(field)) return
      const name = String(field.name ?? 'field')
      properties[name] = avroJson(field.type, warnings, depth + 1)
      const isNullable = Array.isArray(field.type) && (field.type as unknown[]).includes('null')
      if (!isNullable) required.push(name)
    })
    return {
      type: 'object',
      title: node.name,
      properties,
      required: required.length ? required : undefined,
      additionalProperties: false,
    }
  }
  if (typeof type === 'string' && AVRO_PRIMITIVES[type]) {
    const base = avroJson(type, warnings, depth + 1) as Record<string, unknown>
    if (typeof node.logicalType === 'string') base.format = node.logicalType
    return base
  }
  return {}
}

/** JSON Schema → Avro */
function jsonAvro(node: unknown, name: string, warnings: string[], depth = 0): unknown {
  if (depth > 30) {
    warnings.push('嵌套超过 30 层，已截断')
    return 'string'
  }
  if (!isObj(node)) return 'string'
  if (typeof node.$ref === 'string') {
    const ref = node.$ref.split('/').pop() ?? 'Ref'
    return ref
  }
  if (Array.isArray(node.anyOf) || Array.isArray(node.oneOf)) {
    const list = (node.anyOf ?? node.oneOf) as unknown[]
    return list.map((item) => jsonAvro(item, name, warnings, depth + 1))
  }
  const type = node.type
  if (Array.isArray(type)) {
    const list = type.map((item) => jsonAvro({ ...node, type: item }, name, warnings, depth + 1))
    return list
  }
  if (Array.isArray(node.enum)) {
    return { type: 'enum', name: pascal(name), symbols: node.enum.map((item) => String(item)) }
  }
  if (type === 'object' || isObj(node.properties)) {
    const properties = isObj(node.properties) ? node.properties : {}
    const required = Array.isArray(node.required) ? (node.required as string[]) : []
    const fields = Object.keys(properties).map((key) => {
      const childName = name ? name + pascal(key) : pascal(key)
      const child = jsonAvro(properties[key], childName, warnings, depth + 1)
      return required.includes(key) ? { name: key, type: child } : { name: key, type: ['null', child], default: null }
    })
    return { type: 'record', name: pascal(name || 'Root'), fields }
  }
  if (type === 'array') {
    return { type: 'array', items: jsonAvro(node.items, name + 'Item', warnings, depth + 1) }
  }
  if (type === 'string' || node.format === 'date-time') return { type: 'string' }
  if (type === 'integer') return 'long'
  if (type === 'number') return 'double'
  if (type === 'boolean') return 'boolean'
  if (type === 'null') return 'null'
  if (type) return 'string'
  warnings.push('有字段没有 type，已按 string 处理')
  return 'string'
}

function wrapAvroRoot(schema: unknown, name: string, namespace: string): unknown {
  if (isObj(schema) && (schema.type === 'record' || schema.type === 'enum')) {
    const copy: Record<string, unknown> = { ...schema }
    if (!copy.name) copy.name = pascal(name)
    if (namespace && !copy.namespace) copy.namespace = namespace
    return copy
  }
  return { type: 'record', name: pascal(name), namespace: namespace || undefined, fields: [{ name: 'value', type: schema }] }
}

const collectDefinitions = (root: unknown, out: Record<string, unknown>) => {
  if (!isObj(root)) return
  const defs = root.definitions
  if (isObj(defs)) Object.assign(out, defs)
}

export function convertAvro(input: string, options: AvroOptions): AvroResult {
  const warnings: string[] = []
  let parsed: unknown
  try {
    parsed = JSON.parse(input)
  } catch (err) {
    throw new Error('不是合法 JSON：' + (err instanceof Error ? err.message : String(err)))
  }

  if (options.mode === 'json-to-avro') {
    const declared: Record<string, unknown> = {}
    collectDefinitions(parsed, declared)
    const rootName = isObj(parsed) && typeof parsed.title === 'string' ? parsed.title : 'Root'
    if (isObj(parsed) && typeof parsed.$schema === 'string' && !parsed.$schema.includes('json-schema')) {
      warnings.push('输入的 $schema 不是 JSON Schema，仍按 JSON Schema 结构尝试解析')
    }
    const schema = wrapAvroRoot(jsonAvro(parsed, rootName, warnings), rootName, options.namespace)
    const definitions = Object.keys(declared)
    if (definitions.length) warnings.push('顶层 definitions 里的 ' + definitions.length + ' 个定义没有内联，生成的 Avro 可能缺少这些 record 声明')
    return {
      code: JSON.stringify(schema, null, 2) + '\n',
      warnings: [...new Set(warnings)],
      stats: { records: 1, enums: 0, fields: 0 },
    }
  }

  // Avro 输入
  const stats: AvroStats = { records: 0, enums: 0, fields: 0 }
  const declared = new Map<string, string>()
  const rootType = avroTs(parsed, declared, warnings, stats)
  // 按声明顺序输出，被引用的类型在前
  const declarations = [...declared.entries()]
  if (declarations.some(([, block]) => !block)) {
    warnings.push('存在循环引用的 record，输出顺序可能不满足「先定义后使用」，必要时请手工调整')
  }
  const ordered = declarations.map(([, block]) => block).filter(Boolean)

  if (options.mode === 'avro-to-ts') {
    if (!ordered.length) {
      // 顶层是 primitive / array / map / union
      return { code: 'export type Root = ' + rootType + '\n', warnings: [...new Set(warnings)], stats }
    }
    return { code: ordered.join('\n\n') + '\n', warnings: [...new Set(warnings)], stats }
  }

  const schema = avroJson(parsed, warnings)
  const wrapped = isObj(schema) && (schema.type === 'object' || schema.anyOf)
    ? { $schema: 'http://json-schema.org/draft-07/schema#', ...(schema as Record<string, unknown>) }
    : { $schema: 'http://json-schema.org/draft-07/schema#', definitions: {}, ...(schema as Record<string, unknown>) }
  return { code: JSON.stringify(wrapped, null, 2) + '\n', warnings: [...new Set(warnings)], stats }
}

/** 供页面展示用：Avro 顶层是 record 时给出名字 */
export function avroRootName(input: string): string {
  try {
    const parsed = JSON.parse(input)
    if (isObj(parsed) && typeof parsed.name === 'string') return parsed.name
  } catch {
    /* ignore */
  }
  return 'Root'
}

