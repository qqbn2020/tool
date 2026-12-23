/**
 * 用一个简化的 TS 类型解析器（interface / type 字面量）校验 JSON 实样。
 * 只支持开发里常见的写法：可选字段、联合字面量、数组、嵌套对象、Record、类型引用。
 * 不支持泛型函数、映射类型、条件类型、模板字面量类型等高级语法——遇到会降级成 unknown 并给出提示。
 */

export type TypeNode =
  | { kind: 'string' }
  | { kind: 'number' }
  | { kind: 'boolean' }
  | { kind: 'null' }
  | { kind: 'unknown' }
  | { kind: 'literal'; value: string | number | boolean }
  | { kind: 'array'; element: TypeNode }
  | { kind: 'object'; fields: Field[] }
  | { kind: 'record'; value: TypeNode }
  | { kind: 'union'; options: TypeNode[] }
  | { kind: 'ref'; name: string }

export interface Field {
  name: string
  optional: boolean
  type: TypeNode
}

export type Severity = 'error' | 'warn'

export interface Issue {
  path: string
  severity: Severity
  message: string
}

export interface ContractResult {
  rootName: string
  interfaceNames: string[]
  issues: Issue[]
  errorCount: number
  warnCount: number
  checkedFields: number
  notes: string[]
}

const splitTopLevel = (source: string, separators: string[]): string[] => {
  const parts: string[] = []
  let depth = 0
  let current = ''
  let quote: string | null = null
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i] as string
    if (quote) {
      current += char
      if (char === quote && source[i - 1] !== '\\') quote = null
      continue
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char
      current += char
      continue
    }
    if (char === '{' || char === '[' || char === '(' || char === '<') depth += 1
    if (char === '}' || char === ']' || char === ')' || char === '>') depth -= 1
    if (depth === 0 && separators.includes(char)) {
      parts.push(current)
      current = ''
      continue
    }
    current += char
  }
  parts.push(current)
  return parts
}

const stripComments = (source: string): string =>
  source
    // 去掉 // 行注释（跳过字符串内的）
    .replace(/(^|[^:"'`])\/\/[^\n]*/g, '$1')
    // 去掉 /* */ 块注释
    .replace(/\/\*[\s\S]*?\*\//g, '')

export function parseType(source: string): TypeNode {
  const text = source.trim()
  if (!text) return { kind: 'unknown' }

  const parts = splitTopLevel(text, ['|']).map((part) => part.trim()).filter(Boolean)
  if (parts.length > 1) {
    return { kind: 'union', options: parts.map((part) => parseType(part)) }
  }

  if (text.endsWith('[]')) {
    return { kind: 'array', element: parseType(text.slice(0, -2)) }
  }

  const arrayMatch = text.match(/^Array<([\s\S]+)>$/)
  if (arrayMatch) return { kind: 'array', element: parseType(arrayMatch[1] as string) }

  const recordMatch = text.match(/^(?:Record|Map)<\s*[^,>]+,\s*([\s\S]+)>$/)
  if (recordMatch) return { kind: 'record', value: parseType(recordMatch[1] as string) }

  if (text.startsWith('{') && text.endsWith('}')) {
    return { kind: 'object', fields: parseFields(text.slice(1, -1)) }
  }

  if (/^["'`]/.test(text)) {
    return { kind: 'literal', value: text.slice(1, -1) }
  }
  if (text === 'true' || text === 'false') return { kind: 'literal', value: text === 'true' }
  if (/^-?\d+(\.\d+)?$/.test(text)) return { kind: 'literal', value: Number(text) }

  const named = text.replace(/\s+/g, '')
  if (named === 'string' || named === 'String' || named === 'Date' || named === 'ISO8601') return { kind: 'string' }
  if (named === 'number' || named === 'Number') return { kind: 'number' }
  if (named === 'boolean' || named === 'Boolean') return { kind: 'boolean' }
  if (named === 'null') return { kind: 'null' }
  if (named === 'any' || named === 'unknown' || named === 'object' || named === 'Object') return { kind: 'unknown' }
  if (/^[A-Za-z_$][\w$]*$/.test(named)) return { kind: 'ref', name: named }
  return { kind: 'unknown' }
}

export function parseFields(body: string): Field[] {
  return splitTopLevel(body, [';', '\n', ','])
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const match = chunk.match(/^(?:readonly\s+)?([A-Za-z_$][\w$]*|"[^"]+"|'[^']+')\s*(\?)?\s*:\s*([\s\S]+)$/)
      if (!match) return null
      const rawName = match[1] as string
      const name = rawName.replace(/^["']|["']$/g, '')
      return { name, optional: Boolean(match[2]), type: parseType(match[3] as string) } satisfies Field
    })
    .filter((field): field is Field => field !== null)
}

/** 从源码里抽出所有 interface / type 对象声明 */
export function parseDeclarations(source: string): Map<string, TypeNode> {
  const cleaned = stripComments(source)
  const declarations = new Map<string, TypeNode>()
  const pattern = /(?:export\s+)?(?:interface\s+([A-Za-z_$][\w$]*)\s*(?:extends[^{]*)?|type\s+([A-Za-z_$][\w$]*)\s*=)\s*\{/g
  let match: RegExpExecArray | null
  while ((match = pattern.exec(cleaned))) {
    const name = (match[1] ?? match[2]) as string
    const start = pattern.lastIndex - 1
    let depth = 0
    let end = -1
    for (let i = start; i < cleaned.length; i += 1) {
      const char = cleaned[i]
      if (char === '{') depth += 1
      else if (char === '}') {
        depth -= 1
        if (depth === 0) {
          end = i
          break
        }
      }
    }
    if (end === -1) continue
    declarations.set(name, { kind: 'object', fields: parseFields(cleaned.slice(start + 1, end)) })
    pattern.lastIndex = end + 1
  }
  return declarations
}

const describeValue = (value: unknown): string => {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  return typeof value
}

const typeName = (node: TypeNode): string => {
  switch (node.kind) {
    case 'string':
      return 'string'
    case 'number':
      return 'number'
    case 'boolean':
      return 'boolean'
    case 'null':
      return 'null'
    case 'unknown':
      return 'unknown'
    case 'literal':
      return JSON.stringify(node.value)
    case 'array':
      return typeName(node.element) + '[]'
    case 'object':
      return 'object'
    case 'record':
      return 'Record<string, ' + typeName(node.value) + '>'
    case 'union':
      return node.options.map(typeName).join(' | ')
    case 'ref':
      return node.name
    default:
      return 'unknown'
  }
}

interface WalkState {
  issues: Issue[]
  declarations: Map<string, TypeNode>
  checkedFields: number
  notes: Set<string>
}

const pushIssue = (state: WalkState, path: string, severity: Severity, message: string) => {
  state.issues.push({ path: path || '$', severity, message })
}

function validate(value: unknown, node: TypeNode, path: string, state: WalkState): void {
  if (node.kind === 'unknown') return

  if (node.kind === 'union') {
    // 逐个候选尝试，任一通过即视为合法；失败时逐个回滚，避免脏问题混进结果
    for (const option of node.options) {
      const snapshot = state.issues.length
      validate(value, option, path, state)
      if (state.issues.length === snapshot) return
      state.issues.length = snapshot
    }
    pushIssue(state, path, 'error', '值不匹配联合类型 ' + typeName(node) + '，实际是 ' + (JSON.stringify(value) ?? String(value)))
    return
  }

  if (node.kind === 'ref') {
    const target = state.declarations.get(node.name)
    if (!target) {
      state.notes.add('类型 ' + node.name + ' 未在粘贴内容中声明，已按 unknown 处理')
      return
    }
    validate(value, target, path, state)
    return
  }

  if (node.kind === 'array') {
    if (!Array.isArray(value)) {
      pushIssue(state, path, 'error', '应为数组 ' + typeName(node) + '，实际是 ' + describeValue(value))
      return
    }
    value.forEach((item, index) => validate(item, node.element, path + '[' + index + ']', state))
    return
  }

  if (node.kind === 'record') {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      pushIssue(state, path, 'error', '应为对象映射，实际是 ' + describeValue(value))
      return
    }
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      validate(item, node.value, path + '.' + key, state)
    }
    return
  }

  if (node.kind === 'object') {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      pushIssue(state, path, 'error', '应为对象，实际是 ' + describeValue(value))
      return
    }
    const actual = value as Record<string, unknown>
    for (const field of node.fields) {
      const fieldPath = path + '.' + field.name
      state.checkedFields += 1
      const present = Object.prototype.hasOwnProperty.call(actual, field.name)
      if (!present) {
        if (!field.optional) pushIssue(state, fieldPath, 'error', '缺少必填字段（' + typeName(field.type) + '）')
        else state.notes.add(fieldPath + ' 是可选字段，实际未返回')
        continue
      }
      const item = actual[field.name]
      if (item === null) {
        const allowsNull =
          field.optional ||
          (field.type.kind === 'union' && field.type.options.some((option) => option.kind === 'null' || option.kind === 'unknown')) ||
          field.type.kind === 'null' ||
          field.type.kind === 'unknown'
        if (allowsNull) {
          if (!field.optional && field.type.kind !== 'null' && field.type.kind !== 'unknown') {
            pushIssue(state, fieldPath, 'warn', '值为 null，类型声明是 ' + typeName(field.type) + '（只有首尾空白差异时前端容易踩坑）')
          }
        } else {
          pushIssue(state, fieldPath, 'warn', '值为 null，但类型 ' + typeName(field.type) + ' 不允许 null')
        }
        continue
      }
      validate(item, field.type, fieldPath, state)
    }
    const declared = new Set(node.fields.map((field) => field.name))
    for (const key of Object.keys(actual)) {
      if (!declared.has(key)) pushIssue(state, path + '.' + key, 'warn', '多出的字段，类型里没有声明（可能是后端新增或拼写错误）')
    }
    return
  }

  if (node.kind === 'literal') {
    if (value !== node.value) pushIssue(state, path, 'error', '应为字面量 ' + JSON.stringify(node.value) + '，实际是 ' + JSON.stringify(value)?.slice(0, 40))
    return
  }

  if (node.kind === 'string') {
    if (typeof value !== 'string') pushIssue(state, path, 'error', '应为 string，实际是 ' + describeValue(value))
    return
  }
  if (node.kind === 'number') {
    if (typeof value !== 'number' || !Number.isFinite(value)) pushIssue(state, path, 'error', '应为 number，实际是 ' + describeValue(value))
    return
  }
  if (node.kind === 'boolean') {
    if (typeof value !== 'boolean') pushIssue(state, path, 'error', '应为 boolean，实际是 ' + describeValue(value))
    return
  }
  if (node.kind === 'null') {
    if (value !== null) pushIssue(state, path, 'error', '应为 null，实际是 ' + describeValue(value))
  }
}

const collectRefs = (node: TypeNode, out: Set<string>): void => {
  if (node.kind === 'ref') out.add(node.name)
  else if (node.kind === 'array') collectRefs(node.element, out)
  else if (node.kind === 'record') collectRefs(node.value, out)
  else if (node.kind === 'union') node.options.forEach((option) => collectRefs(option, out))
  else if (node.kind === 'object') node.fields.forEach((field) => collectRefs(field.type, out))
}

/** 根类型 = 没有被其他声明引用的那个（通常是接口最外层的响应体） */
export function pickRoot(declarations: Map<string, TypeNode>): string {
  const referenced = new Set<string>()
  for (const node of declarations.values()) collectRefs(node, referenced)
  const names = [...declarations.keys()]
  const unreferenced = names.filter((name) => !referenced.has(name))
  return (unreferenced.at(-1) ?? names.at(-1) ?? '') as string
}

export function checkContract(typeSource: string, jsonText: string): ContractResult {
  if (!typeSource.trim()) throw new Error('请粘贴类型定义')
  if (!jsonText.trim()) throw new Error('请粘贴 JSON 实样')

  let data: unknown
  try {
    data = JSON.parse(jsonText)
  } catch (err) {
    throw new Error('JSON 解析失败：' + (err instanceof Error ? err.message : String(err)))
  }

  const declarations = parseDeclarations(typeSource)
  const interfaceNames = [...declarations.keys()]
  if (interfaceNames.length === 0) throw new Error('没有解析出 interface 或 type 对象声明')

  const rootName = pickRoot(declarations)
  const root = declarations.get(rootName) as TypeNode
  const state: WalkState = { issues: [], declarations, checkedFields: 0, notes: new Set() }

  validate(data, root, '', state)

  const errorCount = state.issues.filter((issue) => issue.severity === 'error').length
  const warnCount = state.issues.length - errorCount

  const notes = [...state.notes]
  if (interfaceNames.length > 1) notes.push('共解析到 ' + interfaceNames.length + ' 个类型，以未被其他类型引用的「' + rootName + '」为根校验')

  return { rootName, interfaceNames, issues: state.issues, errorCount, warnCount, checkedFields: state.checkedFields, notes }
}
