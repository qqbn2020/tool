/**
 * GraphQL SDL → TypeScript 类型
 * 只解析 schema 定义（type / interface / input / enum / union / scalar），
 * 不解析 operation（query / mutation），不做远端 introspection。
 */

export interface GqlOptions {
  /** interface 还是 type 别名 */
  target: 'interface' | 'type'
  /** 是否给带参数的字段生成 XxxArgs 接口 */
  argsInterfaces: boolean
  /** 自定义标量（DateTime、JSON 等）的 TS 映射 */
  scalarMap: Record<string, string>
}

export interface GqlResult {
  code: string
  warnings: string[]
  stats: { types: number; enums: number; inputs: number; unions: number; fields: number }
}

type Token = { value: string; kind: 'name' | 'punct' | 'string' | 'number' }

const PUNCT = new Set(['{', '}', '(', ')', '[', ']', ':', '!', '=', '@', '&', '|', ',', '$'])

export const DEFAULT_SCALARS: Record<string, string> = {
  ID: 'string',
  String: 'string',
  Int: 'number',
  Float: 'number',
  Boolean: 'boolean',
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  const len = input.length
  while (i < len) {
    const ch = input[i]
    if (ch === '#') {
      while (i < len && input[i] !== '\n') i += 1
      continue
    }
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === ',') {
      i += 1
      continue
    }
    // 块字符串（描述）：""" ... """
    if (ch === '"' && input.startsWith('"""', i)) {
      const end = input.indexOf('"""', i + 3)
      i = end === -1 ? len : end + 3
      continue
    }
    if (ch === '"') {
      let j = i + 1
      while (j < len && input[j] !== '"') {
        if (input[j] === '\\') j += 1
        j += 1
      }
      tokens.push({ value: input.slice(i + 1, j), kind: 'string' })
      i = j + 1
      continue
    }
    if (PUNCT.has(ch)) {
      tokens.push({ value: ch, kind: 'punct' })
      i += 1
      continue
    }
    if (/[0-9]/.test(ch) || (ch === '-' && /[0-9]/.test(input[i + 1] ?? ''))) {
      let j = i + 1
      while (j < len && /[0-9.eE+-]/.test(input[j])) j += 1
      tokens.push({ value: input.slice(i, j), kind: 'number' })
      i = j
      continue
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i + 1
      while (j < len && /[A-Za-z0-9_]/.test(input[j])) j += 1
      tokens.push({ value: input.slice(i, j), kind: 'name' })
      i = j
      continue
    }
    throw new Error(`第 ${i + 1} 个字符「${ch}」不是合法的 GraphQL 语法`)
  }
  return tokens
}

interface TypeRef {
  kind: 'named' | 'list'
  name?: string
  ofType?: TypeRef
  nonNull: boolean
}

interface FieldDef {
  name: string
  type: TypeRef
  args: { name: string; type: TypeRef; hasDefault: boolean }[]
}

interface Definition {
  kind: 'type' | 'interface' | 'input' | 'enum' | 'union' | 'scalar'
  name: string
  implements: string[]
  fields: FieldDef[]
  values: string[]
  members: string[]
}

class Cursor {
  pos = 0
  tokens: Token[]
  constructor(tokens: Token[]) {
    this.tokens = tokens
  }
  peek(offset = 0): Token | undefined {
    return this.tokens[this.pos + offset]
  }
  next(): Token {
    const token = this.tokens[this.pos]
    if (!token) throw new Error('SDL 意外结束，可能是括号没有闭合')
    this.pos += 1
    return token
  }
  eat(value: string): boolean {
    if (this.peek()?.value === value && this.peek()?.kind === 'punct') {
      this.pos += 1
      return true
    }
    return false
  }
  expect(value: string) {
    const token = this.next()
    if (token.value !== value) throw new Error(`期望「${value}」，实际读到「${token.value}」`)
  }
  done(): boolean {
    return this.pos >= this.tokens.length
  }
}

function parseTypeRef(cursor: Cursor): TypeRef {
  let ref: TypeRef
  if (cursor.eat('[')) {
    const inner = parseTypeRef(cursor)
    cursor.expect(']')
    ref = { kind: 'list', ofType: inner, nonNull: false }
  } else {
    const token = cursor.next()
    if (token.kind !== 'name') throw new Error(`字段类型应该是名称，读到「${token.value}」`)
    ref = { kind: 'named', name: token.value, nonNull: false }
  }
  if (cursor.eat('!')) ref.nonNull = true
  return ref
}

/** 跳过指令，例如 @deprecated(reason: "x") */
function skipDirectives(cursor: Cursor) {
  while (cursor.peek()?.kind === 'punct' && cursor.peek()?.value === '@') {
    cursor.next()
    const name = cursor.next()
    if (name.kind !== 'name') throw new Error('指令后面缺少名称')
    if (cursor.peek()?.value === '(') skipBalanced(cursor, '(', ')')
  }
}

function skipBalanced(cursor: Cursor, open: string, close: string) {
  cursor.expect(open)
  let depth = 1
  while (depth > 0) {
    const token = cursor.next()
    if (token.kind !== 'punct') continue
    if (token.value === open) depth += 1
    else if (token.value === close) depth -= 1
  }
}

function parseFieldDefs(cursor: Cursor): FieldDef[] {
  const fields: FieldDef[] = []
  cursor.expect('{')
  while (!cursor.eat('}')) {
    if (cursor.done()) throw new Error('字段列表缺少「}」')
    const nameToken = cursor.next()
    if (nameToken.kind !== 'name') throw new Error(`字段名不合法：「${nameToken.value}」`)
    const args: FieldDef['args'] = []
    if (cursor.peek()?.value === '(') {
      cursor.expect('(')
      while (!cursor.eat(')')) {
        const argName = cursor.next()
        if (argName.kind !== 'name') throw new Error(`参数名不合法：「${argName.value}」`)
        cursor.expect(':')
        const argType = parseTypeRef(cursor)
        let hasDefault = false
        if (cursor.eat('=')) {
          hasDefault = true
          // 默认值可能是标量、枚举、列表或对象
          const token = cursor.next()
          if (token.value === '[' || token.value === '{')
            skipBalanced(cursor, token.value, token.value === '[' ? ']' : '}')
        }
        skipDirectives(cursor)
        args.push({ name: argName.value, type: argType, hasDefault })
      }
    }
    cursor.expect(':')
    const type = parseTypeRef(cursor)
    // input 字段可以带默认值：status: Status = ONLINE
    if (cursor.eat('=')) {
      const token = cursor.next()
      if (token.value === '[' || token.value === '{') skipBalanced(cursor, token.value, token.value === '[' ? ']' : '}')
    }
    skipDirectives(cursor)
    fields.push({ name: nameToken.value, type, args })
  }
  return fields
}

export function parseSdl(input: string): Definition[] {
  const tokens = tokenize(input)
  const cursor = new Cursor(tokens)
  const definitions: Definition[] = []
  while (!cursor.done()) {
    const keyword = cursor.next()
    if (keyword.kind !== 'name') throw new Error(`无法识别的顶层标记「${keyword.value}」`)
    const word = keyword.value
    if (word === 'schema' || word === 'directive' || word === 'extend') {
      // 跳过整段定义
      if (cursor.peek()?.value === '{') skipBalanced(cursor, '{', '}')
      else {
        while (!cursor.done() && cursor.peek()?.value !== '{' && cursor.peek()?.value !== 'type') cursor.next()
        if (cursor.peek()?.value === '{') skipBalanced(cursor, '{', '}')
      }
      continue
    }
    if (word === 'scalar') {
      const name = cursor.next()
      if (name.kind !== 'name') throw new Error('scalar 后面缺少名称')
      skipDirectives(cursor)
      definitions.push({ kind: 'scalar', name: name.value, implements: [], fields: [], values: [], members: [] })
      continue
    }
    if (word === 'union') {
      const name = cursor.next()
      if (name.kind !== 'name') throw new Error('union 后面缺少名称')
      skipDirectives(cursor)
      cursor.expect('=')
      const members: string[] = []
      while (!cursor.done()) {
        const token = cursor.peek()
        if (!token || token.kind !== 'name') break
        if (token.value === 'type' || token.value === 'enum' || token.value === 'input' || token.value === 'interface') break
        members.push(cursor.next().value)
        if (!cursor.eat('|')) break
      }
      definitions.push({ kind: 'union', name: name.value, implements: [], fields: [], values: [], members })
      continue
    }
    if (word === 'enum') {
      const name = cursor.next()
      if (name.kind !== 'name') throw new Error('enum 后面缺少名称')
      skipDirectives(cursor)
      cursor.expect('{')
      const values: string[] = []
      while (!cursor.eat('}')) {
        const token = cursor.next()
        if (token.kind !== 'name') throw new Error(`枚举值不合法：「${token.value}」`)
        values.push(token.value)
        skipDirectives(cursor)
      }
      definitions.push({ kind: 'enum', name: name.value, implements: [], fields: [], values, members: [] })
      continue
    }
    if (word === 'type' || word === 'interface' || word === 'input') {
      const name = cursor.next()
      if (name.kind !== 'name') throw new Error(`${word} 后面缺少名称`)
      const implementsList: string[] = []
      if (cursor.peek()?.value === 'implements') {
        cursor.next()
        cursor.eat('&')
        while (cursor.peek()?.kind === 'name') implementsList.push(cursor.next().value)
      }
      skipDirectives(cursor)
      const fields = parseFieldDefs(cursor)
      definitions.push({
        kind: word as Definition['kind'],
        name: name.value,
        implements: implementsList,
        fields,
        values: [],
        members: [],
      })
      continue
    }
    throw new Error(`不支持的顶层关键字「${word}」（只处理 type / interface / input / enum / union / scalar）`)
  }
  return definitions
}

const pascal = (name: string) => name.replace(/(^\w|_\w)/g, (all) => all.replace('_', '').toUpperCase())

function tsType(ref: TypeRef, resolve: (name: string) => string): string {
  const core = (node: TypeRef): string => {
    if (node.kind === 'list' && node.ofType) {
      const inner = tsType(node.ofType, resolve)
      return /[|&]/.test(inner) ? `(${inner})[]` : `${inner}[]`
    }
    return resolve(node.name ?? '')
  }
  const base = core(ref)
  return ref.nonNull ? base : `${base} | null`
}

export function gqlToTs(input: string, options: GqlOptions): GqlResult {
  const warnings: string[] = []
  const definitions = parseSdl(input)
  if (!definitions.length) throw new Error('没有解析到任何定义，请确认粘贴的是 SDL（type Query { … } 这种）')

  const declared = new Map(definitions.map((def) => [def.name, def]))
  const scalarMap = { ...DEFAULT_SCALARS, ...options.scalarMap }

  const resolve = (name: string): string => {
    const mapped = scalarMap[name]
    if (mapped) return mapped
    const def = declared.get(name)
    if (!def) {
      warnings.push(`字段类型「${name}」在 SDL 里没有定义，已按 unknown 处理`)
      return 'unknown'
    }
    return def.kind === 'enum' ? pascal(def.name) : def.name
  }

  const blocks: string[] = []
  const stats = { types: 0, enums: 0, inputs: 0, unions: 0, fields: 0 }

  // 自定义标量：只提示一次
  for (const def of definitions) {
    if (def.kind === 'scalar' && !scalarMap[def.name]) {
      warnings.push(`自定义标量「${def.name}」没有映射，已按 unknown 处理（可在下方映射表里改成 string / number）`)
    }
  }

  for (const def of definitions) {
    if (def.kind === 'scalar') continue
    if (def.kind === 'enum') {
      stats.enums += 1
      const name = pascal(def.name)
      const union = def.values.map((value) => `'${value}'`).join(' | ')
      blocks.push(
        [`export type ${name} = ${union || 'never'}`, '', `export const ${name}Values = [${def.values.map((value) => `'${value}'`).join(', ')}] as const`].join('\n'),
      )
      continue
    }
    if (def.kind === 'union') {
      stats.unions += 1
      const members = def.members.map((member) => resolve(member)).join(' | ')
      blocks.push(`export type ${def.name} = ${members || 'never'}`)
      continue
    }

    const lines: string[] = []
    const argsBlocks: string[] = []
    const members = def.fields.map((field) => {
      stats.fields += 1
      const type = tsType(field.type, resolve)
      if (options.argsInterfaces && field.args.length) {
        const argName = `${pascal(def.name)}${pascal(field.name)}Args`
        const argLines = field.args.map((arg) => {
          const argType = tsType(arg.type, resolve)
          return `  ${arg.name}${arg.type.nonNull && !arg.hasDefault ? '' : '?'}: ${argType}`
        })
        argsBlocks.push(`export interface ${argName} {\n${argLines.join('\n')}\n}`)
      }
      return `  ${field.name}: ${type}`
    })

    if (def.kind === 'input') stats.inputs += 1
    else stats.types += 1

    if (options.target === 'type') {
      const head = def.implements.length ? `export type ${def.name} = ${def.implements.join(' & ')} & {` : `export type ${def.name} = {`
      blocks.push(`${head}\n${members.join('\n')}\n}`)
    } else if (def.implements.length) {
      blocks.push(`export interface ${def.name} extends ${def.implements.join(', ')} {\n${members.join('\n')}\n}`)
    } else {
      lines.push(`export interface ${def.name} {`, ...members, '}')
      blocks.push(lines.join('\n'))
    }
    blocks.push(...argsBlocks)
  }

  if (!blocks.length) throw new Error('SDL 里只有 scalar 定义，没有可生成的类型')

  return {
    code: `${blocks.join('\n\n')}\n`,
    warnings: [...new Set(warnings)],
    stats,
  }
}
