/**
 * TypeScript 类型 / 接口 → Zod schema
 * 只处理类型声明（interface、type 别名），不解析函数、泛型约束与装饰器。
 */

export interface TsToZodOptions {
  /** 生成 export 还是普通 const */
  exported: boolean
  /** 递归类型是否补 z.ZodType<T> 标注（不标注会导致 TS7022） */
  annotateRecursive: boolean
}

export interface TsToZodResult {
  code: string
  warnings: string[]
  stats: { interfaces: number; types: number; fields: number; recursive: number }
}

type Node =
  | { kind: 'ref'; name: string; args: Node[] }
  | { kind: 'literal'; value: string; type: 'string' | 'number' | 'boolean' }
  | { kind: 'array'; element: Node }
  | { kind: 'tuple'; elements: Node[] }
  | { kind: 'union'; members: Node[] }
  | { kind: 'object'; members: Member[] }

interface Member {
  key: string
  optional: boolean
  type: Node
}

interface Declaration {
  name: string
  node: Node
  kind: 'interface' | 'type'
}

interface Token {
  value: string
  kind: 'name' | 'string' | 'number' | 'punct'
}

const PRIMITIVES = new Set(['any', 'unknown', 'never', 'void', 'object', 'symbol'])

const quoteChar = String.fromCharCode(96)

function tokenize(input: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  while (i < input.length) {
    const ch = input[i]
    if (ch === '/' && input[i + 1] === '/') {
      while (i < input.length && input[i] !== '\n') i += 1
      continue
    }
    if (ch === '/' && input[i + 1] === '*') {
      const end = input.indexOf('*/', i + 2)
      i = end === -1 ? input.length : end + 2
      continue
    }
    if (/\s/.test(ch)) {
      i += 1
      continue
    }
    if (ch === '"' || ch === "'" || ch === quoteChar) {
      const quote = ch
      let j = i + 1
      let value = ''
      while (j < input.length && input[j] !== quote) {
        if (input[j] === '\\') {
          value += input[j + 1] ?? ''
          j += 2
          continue
        }
        value += input[j]
        j += 1
      }
      tokens.push({ value, kind: 'string' })
      i = j + 1
      continue
    }
    if (/[0-9]/.test(ch)) {
      let j = i + 1
      while (j < input.length && /[0-9._]/.test(input[j])) j += 1
      tokens.push({ value: input.slice(i, j), kind: 'number' })
      i = j
      continue
    }
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1
      while (j < input.length && /[A-Za-z0-9_$]/.test(input[j])) j += 1
      tokens.push({ value: input.slice(i, j), kind: 'name' })
      i = j
      continue
    }
    tokens.push({ value: ch, kind: 'punct' })
    i += 1
  }
  return tokens
}

class Parser {
  tokens: Token[]
  pos = 0
  constructor(tokens: Token[]) {
    this.tokens = tokens
  }
  peek(offset = 0): Token | undefined {
    return this.tokens[this.pos + offset]
  }
  at(value: string): boolean {
    const token = this.peek()
    return Boolean(token && token.value === value)
  }
  next(): Token {
    const token = this.tokens[this.pos]
    if (!token) throw new Error('类型声明意外结束，可能是括号没有闭合')
    this.pos += 1
    return token
  }
  eat(value: string): boolean {
    if (this.at(value)) {
      this.pos += 1
      return true
    }
    return false
  }
  expect(value: string) {
    const token = this.next()
    if (token.value !== value) throw new Error('期望「' + value + '」，实际读到「' + token.value + '」')
  }
  done(): boolean {
    return this.pos >= this.tokens.length
  }
}

function parseMembers(parser: Parser): Member[] {
  const members: Member[] = []
  parser.expect('{')
  while (!parser.eat('}')) {
    if (parser.done()) throw new Error('对象类型缺少「}」')
    if (parser.at('readonly')) parser.next()
    if (parser.eat('[')) {
      // 索引签名 [key: string]: T —— 记成 __index，外层转成 z.record
      while (!parser.eat(']')) parser.next()
      parser.expect(':')
      members.push({ key: '__index', optional: false, type: parseType(parser) })
      parser.eat(';')
      parser.eat(',')
      continue
    }
    const keyToken = parser.next()
    const optional = parser.eat('?')
    parser.expect(':')
    members.push({ key: keyToken.value, optional, type: parseType(parser) })
    parser.eat(';')
    parser.eat(',')
  }
  return members
}

function parsePrimary(parser: Parser): Node {
  const token = parser.peek()
  if (!token) throw new Error('缺少类型')
  if (token.value === '{') return { kind: 'object', members: parseMembers(parser) }
  if (token.value === '[') {
    parser.next()
    const elements: Node[] = []
    while (!parser.at(']')) {
      elements.push(parseType(parser))
      if (!parser.eat(',')) break
    }
    parser.expect(']')
    return { kind: 'tuple', elements }
  }
  if (token.value === '(') {
    parser.next()
    const inner = parseType(parser)
    parser.expect(')')
    return inner
  }
  if (token.kind === 'string') {
    parser.next()
    return { kind: 'literal', value: token.value, type: 'string' }
  }
  if (token.kind === 'number') {
    parser.next()
    return { kind: 'literal', value: token.value, type: 'number' }
  }
  if (token.kind === 'name') {
    parser.next()
    if (token.value === 'true' || token.value === 'false') return { kind: 'literal', value: token.value, type: 'boolean' }
    const args: Node[] = []
    if (parser.eat('<')) {
      while (!parser.at('>')) {
        args.push(parseType(parser))
        if (!parser.eat(',')) break
      }
      parser.expect('>')
    }
    return { kind: 'ref', name: token.value, args }
  }
  throw new Error('无法识别的类型标记「' + token.value + '」')
}

function parseType(parser: Parser): Node {
  const parts: Node[] = []
  for (;;) {
    let base = parsePrimary(parser)
    while (parser.at('[') && parser.peek(1)?.value === ']') {
      parser.next()
      parser.next()
      base = { kind: 'array', element: base }
    }
    parts.push(base)
    if (parser.at('|')) {
      parser.next()
      continue
    }
    break
  }
  return parts.length === 1 ? parts[0] : { kind: 'union', members: parts }
}

function skipAngles(parser: Parser) {
  if (!parser.eat('<')) return
  let depth = 1
  while (depth > 0 && !parser.done()) {
    const token = parser.next()
    if (token.value === '<') depth += 1
    if (token.value === '>') depth -= 1
  }
}

function parseDeclarations(input: string): Declaration[] {
  const parser = new Parser(tokenize(input))
  const declarations: Declaration[] = []
  while (!parser.done()) {
    const token = parser.next()
    if (token.value === 'export' || token.value === 'declare' || token.value === 'default') continue
    if (token.value === 'interface' || token.value === 'type') {
      const nameToken = parser.next()
      if (nameToken.kind !== 'name') throw new Error('类型名不合法：' + nameToken.value)
      skipAngles(parser)
      if (token.value === 'interface') {
        if (parser.eat('extends')) {
          while (!parser.done() && !parser.at('{')) parser.next()
        }
        declarations.push({ name: nameToken.value, kind: 'interface', node: { kind: 'object', members: parseMembers(parser) } })
      } else {
        parser.expect('=')
        declarations.push({ name: nameToken.value, kind: 'type', node: parseType(parser) })
        parser.eat(';')
      }
      continue
    }
    throw new Error('只支持 interface / type 声明，遇到「' + token.value + '」')
  }
  return declarations
}

const tid = (name: string) => name

function zodExpr(node: Node, declared: Map<string, Declaration>, warnings: string[]): string {
  if (node.kind === 'literal') {
    if (node.type === 'boolean') return 'z.literal(' + node.value + ')'
    if (node.type === 'number') return 'z.literal(' + node.value + ')'
    return 'z.literal(' + JSON.stringify(node.value) + ')'
  }
  if (node.kind === 'array') return 'z.array(' + zodExpr(node.element, declared, warnings) + ')'
  if (node.kind === 'tuple') return 'z.tuple([' + node.elements.map((item) => zodExpr(item, declared, warnings)).join(', ') + '])'
  if (node.kind === 'object') {
    const members = node.members.filter((member) => member.key !== '__index')
    const indexMember = node.members.find((member) => member.key === '__index')
    if (indexMember && members.length) {
      warnings.push('对象同时有具名字段和索引签名，索引签名部分已忽略（Zod 里需要写成 .catchall() 或 z.record）')
    }
    if (!members.length) {
      const index = node.members.find((member) => member.key === '__index')
      if (index) return 'z.record(z.string(), ' + zodExpr(index.type, declared, warnings) + ')'
      return 'z.object({})'
    }
    const body = members
      .map((member) => {
        const key = /^[A-Za-z_$][\w$]*$/.test(member.key) ? member.key : JSON.stringify(member.key)
        let expr = zodExpr(member.type, declared, warnings)
        if (member.optional) expr += '.optional()'
        return '  ' + key + ': ' + expr + ','
      })
      .join('\n')
    return 'z.object({\n' + body + '\n})'
  }
  if (node.kind === 'union') {
    const literals = node.members.filter((item) => item.kind === 'literal' && item.type === 'string')
    if (literals.length === node.members.length && literals.length > 1) {
      const values = node.members.map((item) => JSON.stringify(item.kind === 'literal' ? item.value : '')).join(', ')
      return 'z.enum([' + values + '])'
    }
    const rest = node.members.filter((item) => !(item.kind === 'ref' && (item.name === 'null' || item.name === 'undefined')))
    const hasNull = node.members.some((item) => item.kind === 'ref' && item.name === 'null')
    const hasUndefined = node.members.some((item) => item.kind === 'ref' && item.name === 'undefined')
    let expr = rest.length === 1 ? zodExpr(rest[0], declared, warnings) : 'z.union([' + rest.map((item) => zodExpr(item, declared, warnings)).join(', ') + '])'
    if (hasNull) expr += '.nullable()'
    if (hasUndefined) expr += '.optional()'
    return expr
  }
  // ref
  const name = node.name
  const simple: Record<string, string> = {
    string: 'z.string()',
    number: 'z.number()',
    boolean: 'z.boolean()',
    any: 'z.any()',
    unknown: 'z.unknown()',
    object: 'z.unknown()',
    never: 'z.never()',
    void: 'z.void()',
    null: 'z.null()',
    undefined: 'z.undefined()',
    bigint: 'z.bigint()',
    Date: 'z.date()',
  }
  if (simple[name]) return simple[name]
  if (name === 'Array' && node.args[0]) return 'z.array(' + zodExpr(node.args[0], declared, warnings) + ')'
  if (name === 'Record' && node.args[1]) {
    return 'z.record(' + zodExpr(node.args[0], declared, warnings) + ', ' + zodExpr(node.args[1], declared, warnings) + ')'
  }
  if (declared.has(name)) return 'z.lazy(() => ' + tid(name) + ')'
  if (PRIMITIVES.has(name)) return 'z.unknown()'
  warnings.push('类型「' + name + '」没有在本次输入里声明，已按 z.unknown() 处理')
  return 'z.unknown()'
}

function collectRefs(node: Node, out: Set<string>) {
  if (node.kind === 'ref') {
    out.add(node.name)
    node.args.forEach((arg) => collectRefs(arg, out))
    return
  }
  if (node.kind === 'array') return collectRefs(node.element, out)
  if (node.kind === 'tuple') {
    node.elements.forEach((element) => collectRefs(element, out))
    return
  }
  if (node.kind === 'union') {
    node.members.forEach((member) => collectRefs(member, out))
    return
  }
  if (node.kind === 'object') node.members.forEach((member) => collectRefs(member.type, out))
}

function tsText(node: Node): string {
  if (node.kind === 'literal') return node.type === 'string' ? JSON.stringify(node.value) : node.value
  if (node.kind === 'array') {
    const inner = tsText(node.element)
    return /[|&]/.test(inner) ? '(' + inner + ')[]' : inner + '[]'
  }
  if (node.kind === 'tuple') return '[' + node.elements.map(tsText).join(', ') + ']'
  if (node.kind === 'union') return node.members.map(tsText).join(' | ')
  if (node.kind === 'object') {
    return '{ ' + node.members.map((member) => member.key + (member.optional ? '?' : '') + ': ' + tsText(member.type)).join('; ') + ' }'
  }
  return node.args.length ? node.name + '<' + node.args.map(tsText).join(', ') + '>' : node.name
}

export function tsToZod(input: string, options: TsToZodOptions): TsToZodResult {
  const warnings: string[] = []
  const declarations = parseDeclarations(input)
  if (!declarations.length) throw new Error('没有解析到 interface 或 type 声明')
  const declared = new Map(declarations.map((declaration) => [declaration.name, declaration]))

  const deps = new Map<string, string[]>()
  for (const declaration of declarations) {
    const refs = new Set<string>()
    collectRefs(declaration.node, refs)
    deps.set(declaration.name, [...refs].filter((name) => declared.has(name)))
  }
  const reaches = (from: string, target: string, seen: Set<string>): boolean => {
    if (from === target) return true
    if (seen.has(from)) return false
    seen.add(from)
    return (deps.get(from) ?? []).some((next) => reaches(next, target, seen))
  }
  const recursive = new Set<string>()
  for (const declaration of declarations) {
    const next = deps.get(declaration.name) ?? []
    if (next.some((name) => reaches(name, declaration.name, new Set()))) recursive.add(declaration.name)
  }

  const stats = { interfaces: 0, types: 0, fields: 0, recursive: recursive.size }
  const blocks: string[] = []
  const prefix = options.exported ? 'export ' : ''

  for (const declaration of declarations) {
    if (declaration.kind === 'interface') stats.interfaces += 1
    else stats.types += 1
    if (declaration.node.kind === 'object') {
      stats.fields += declaration.node.members.filter((member) => member.key !== '__index').length
    }
    const expr = zodExpr(declaration.node, declared, warnings)
    const name = declaration.name
    if (recursive.has(name) && options.annotateRecursive) {
      blocks.push(prefix + 'type ' + name + ' = ' + tsText(declaration.node) + '\n' + prefix + 'const ' + name + ': z.ZodType<' + name + '> = ' + expr)
    } else {
      blocks.push(prefix + 'const ' + name + ' = ' + expr + '\n' + prefix + 'type ' + name + ' = z.infer<typeof ' + name + '>')
    }
  }

  if (recursive.size && !options.annotateRecursive) {
    warnings.push('存在递归类型但没有开启 z.ZodType<T> 标注，生成的代码可能报 TS7022')
  }

  return { code: blocks.join('\n\n') + '\n', warnings: [...new Set(warnings)], stats }
}
