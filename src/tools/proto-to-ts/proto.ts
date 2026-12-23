/**
 * .proto（proto2 / proto3 常用子集）→ TypeScript 接口生成器：
 * 支持 message、嵌套 message、enum、oneof、map、repeated、optional、reserved、service（忽略）。
 * 不做运行时，只产出纯类型声明，遇到无法识别的自定义类型会明确标注并给出警告。
 */

export interface ProtoToTsOptions {
  camelCase: boolean
  enumStyle: 'enum' | 'union'
  int64AsString: boolean
}

export interface ProtoToTsResult {
  code: string
  messages: number
  enums: number
  warnings: string[]
  syntax: string
  packageName: string
}

interface ProtoField {
  name: string
  type: string
  repeated: boolean
  optional: boolean
  mapKey?: string
  mapValue?: string
  oneof?: string
}

interface ProtoMessage {
  name: string
  path: string[]
  fields: ProtoField[]
}

interface ProtoEnum {
  name: string
  path: string[]
  values: Array<{ name: string; value: number }>
}

type Token = { type: 'id' | 'string' | 'number' | 'symbol'; value: string }

const SYMBOLS = new Set(['{', '}', '(', ')', '[', ']', '<', '>', '=', ',', ';', '.', ':'])

function tokenize(source: string): Token[] {
  const tokens: Token[] = []
  let index = 0
  while (index < source.length) {
    const char = source[index]
    if (/\s/.test(char)) {
      index += 1
      continue
    }
    if (char === '/' && source[index + 1] === '/') {
      while (index < source.length && source[index] !== '\n') index += 1
      continue
    }
    if (char === '/' && source[index + 1] === '*') {
      const end = source.indexOf('*/', index + 2)
      index = end === -1 ? source.length : end + 2
      continue
    }
    if (char === '"' || char === "'") {
      const quote = char
      let value = ''
      index += 1
      while (index < source.length && source[index] !== quote) {
        if (source[index] === '\\') {
          value += source[index + 1] ?? ''
          index += 2
          continue
        }
        value += source[index]
        index += 1
      }
      index += 1
      tokens.push({ type: 'string', value })
      continue
    }
    if (/[A-Za-z_]/.test(char)) {
      let value = ''
      while (index < source.length && /[A-Za-z0-9_]/.test(source[index])) {
        value += source[index]
        index += 1
      }
      tokens.push({ type: 'id', value })
      continue
    }
    if (/[0-9-+]/.test(char)) {
      let value = ''
      while (index < source.length && /[0-9a-fA-FxX.eE+-]/.test(source[index])) {
        value += source[index]
        index += 1
      }
      tokens.push({ type: 'number', value })
      continue
    }
    if (SYMBOLS.has(char)) {
      tokens.push({ type: 'symbol', value: char })
      index += 1
      continue
    }
    index += 1
  }
  return tokens
}

const SCALARS: Record<string, string> = {
  double: 'number',
  float: 'number',
  int32: 'number',
  int64: 'number',
  uint32: 'number',
  uint64: 'number',
  sint32: 'number',
  sint64: 'number',
  fixed32: 'number',
  fixed64: 'number',
  sfixed32: 'number',
  sfixed64: 'number',
  bool: 'boolean',
  string: 'string',
  bytes: 'Uint8Array',
}

const INT64_TYPES = new Set(['int64', 'uint64', 'sint64', 'fixed64', 'sfixed64'])

const WELL_KNOWN: Record<string, string> = {
  'google.protobuf.Timestamp': 'string',
  'google.protobuf.Duration': 'string',
  'google.protobuf.Empty': 'Record<string, never>',
  'google.protobuf.Any': 'unknown',
  'google.protobuf.Struct': 'Record<string, unknown>',
  'google.protobuf.Value': 'unknown',
  'google.protobuf.ListValue': 'unknown[]',
  'google.protobuf.FieldMask': 'string',
  'google.protobuf.StringValue': 'string',
  'google.protobuf.Int32Value': 'number',
  'google.protobuf.Int64Value': 'number',
  'google.protobuf.BoolValue': 'boolean',
  'google.protobuf.DoubleValue': 'number',
}

const camel = (name: string) => name.replace(/_([a-z0-9])/g, (_, char: string) => char.toUpperCase())
const pascal = (name: string) => {
  const value = camel(name)
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function protoToTs(source: string, options: ProtoToTsOptions): ProtoToTsResult {
  const tokens = tokenize(source)
  let cursor = 0
  const warnings: string[] = []
  const messages: ProtoMessage[] = []
  const enums: ProtoEnum[] = []
  let syntax = 'proto3'
  let packageName = ''

  const peek = () => tokens[cursor]
  const next = () => tokens[cursor++]
  const expect = (value: string) => {
    const token = next()
    if (!token || token.value !== value) throw new Error(`第 ${cursor} 个标记处应为「${value}」，实际是「${token?.value ?? '结尾'}」`)
    return token
  }
  const skipStatement = () => {
    let depth = 0
    while (cursor < tokens.length) {
      const token = next()
      if (!token) return
      if (token.value === '{' || token.value === '<' || token.value === '[') depth += 1
      if (token.value === '}' || token.value === '>' || token.value === ']') depth -= 1
      if (token.value === ';' && depth <= 0) return
      if (token.value === '}' && depth < 0) {
        cursor -= 1
        return
      }
    }
  }

  const parseField = (holder: ProtoField[], path: string[], oneof?: string) => {
    let repeated = false
    let optional = false
    let token = next()
    if (!token) return
    if (token.value === 'repeated') {
      repeated = true
      token = next()
    } else if (token.value === 'optional') {
      optional = true
      token = next()
    } else if (token.value === 'required') {
      warnings.push(`${path.join('.')} 里有 proto2 的 required 字段，已按必填处理`)
      token = next()
    }
    if (!token) return

    let mapKey: string | undefined
    let mapValue: string | undefined
    let type = ''

    if (token.value === 'map') {
      expect('<')
      mapKey = next()?.value ?? 'string'
      expect(',')
      const valueToken = next()
      mapValue = valueToken?.type === 'symbol' && valueToken.value === '.' ? `.${next()?.value ?? ''}` : valueToken?.value ?? 'string'
      // 支持 google.protobuf.X 这类点号类型
      while (peek() && peek().value === '.') {
        next()
        mapValue += `.${next()?.value ?? ''}`
      }
      expect('>')
      type = 'map'
    } else if (token.value === 'group') {
      warnings.push('group 语法已废弃，本工具忽略该字段')
      skipStatement()
      return
    } else {
      type = token.value
      if (type === '.') type = ''
      while (peek() && peek().value === '.') {
        next()
        type += `.${next()?.value ?? ''}`
      }
      if (type.startsWith('.')) type = type.slice(1)
    }

    const nameToken = next()
    if (!nameToken || nameToken.type !== 'id') {
      warnings.push(`${path.join('.')} 里有无法识别的字段声明，已跳过`)
      skipStatement()
      return
    }
    if (peek() && peek().value === '=') {
      next()
      next()
    }
    if (peek() && peek().value === '[') {
      let depth = 0
      while (cursor < tokens.length) {
        const inner = next()
        if (inner.value === '[') depth += 1
        if (inner.value === ']') {
          depth -= 1
          if (depth === 0) break
        }
      }
    }
    if (peek() && peek().value === ';') next()

    holder.push({
      name: nameToken.value,
      type: type === 'map' ? 'map' : type,
      repeated,
      optional,
      mapKey,
      mapValue,
      oneof,
    })
  }

  const parseEnum = (path: string[]) => {
    const nameToken = next()
    if (!nameToken) return
    const name = nameToken.value
    expect('{')
    const values: Array<{ name: string; value: number }> = []
    while (cursor < tokens.length) {
      const token = peek()
      if (!token) break
      if (token.value === '}') {
        next()
        break
      }
      if (token.value === ';' || token.value === ',') {
        next()
        continue
      }
      if (token.value === 'option' || token.value === 'reserved') {
        skipStatement()
        continue
      }
      const valueName = next()?.value ?? ''
      if (peek() && peek().value === '=') {
        next()
        const numberToken = next()
        const value = Number(numberToken?.value ?? '0')
        if (Number.isFinite(value)) values.push({ name: valueName, value })
      }
      if (peek() && peek().value === '[') {
        while (cursor < tokens.length && next().value !== ']') {
          /* 跳过字段选项 */
        }
      }
      if (peek() && peek().value === ';') next()
    }
    enums.push({ name, path: [...path, name], values })
  }

  const parseMessage = (path: string[]) => {
    const nameToken = next()
    if (!nameToken) return
    const name = nameToken.value
    const messagePath = [...path, name]
    const message: ProtoMessage = { name, path: messagePath, fields: [] }
    messages.push(message)
    expect('{')
    while (cursor < tokens.length) {
      const token = peek()
      if (!token) break
      if (token.value === '}') {
        next()
        break
      }
      if (token.value === 'message') {
        next()
        parseMessage(messagePath)
        continue
      }
      if (token.value === 'enum') {
        next()
        parseEnum(messagePath)
        continue
      }
      if (token.value === 'oneof') {
        next()
        const oneofName = next()?.value ?? 'oneof'
        expect('{')
        while (cursor < tokens.length) {
          const inner = peek()
          if (!inner) break
          if (inner.value === '}') {
            next()
            break
          }
          if (inner.value === 'option') {
            skipStatement()
            continue
          }
          if (inner.value === ';') {
            next()
            continue
          }
          parseField(message.fields, messagePath, oneofName)
        }
        continue
      }
      if (token.value === 'reserved' || token.value === 'option' || token.value === 'extensions') {
        skipStatement()
        continue
      }
      if (token.value === 'map' || token.value === 'repeated' || token.value === 'optional' || token.value === 'required' || token.value === 'group' || token.type === 'id' || token.value === '.') {
        parseField(message.fields, messagePath)
        continue
      }
      next()
    }
  }

  while (cursor < tokens.length) {
    const token = peek()
    if (!token) break
    if (token.value === 'syntax') {
      next()
      expect('=')
      syntax = next()?.value ?? 'proto3'
      if (peek() && peek().value === ';') next()
      continue
    }
    if (token.value === 'package') {
      next()
      let value = next()?.value ?? ''
      while (peek() && peek().value === '.') {
        next()
        value += `.${next()?.value ?? ''}`
      }
      packageName = value
      if (peek() && peek().value === ';') next()
      continue
    }
    if (token.value === 'message') {
      next()
      parseMessage([])
      continue
    }
    if (token.value === 'enum') {
      next()
      parseEnum([])
      continue
    }
    if (token.value === 'service' || token.value === 'extend') {
      warnings.push(`${token.value} 块（RPC 定义）不参与类型生成，已忽略`)
      skipStatement()
      continue
    }
    if (token.value === 'import' || token.value === 'option') {
      skipStatement()
      continue
    }
    next()
  }

  if (!messages.length && !enums.length) throw new Error('没有解析到 message 或 enum，请确认内容是 .proto 源码')

  // 类型名注册：完整路径 → TS 名
  const tsName = (path: string[]) => path.map((part) => pascal(part)).join('')
  const byFullName = new Map<string, string>()
  const byShortName = new Map<string, string[]>()
  messages.forEach((message) => {
    byFullName.set(message.path.join('.'), tsName(message.path))
    const short = message.path[message.path.length - 1]
    byShortName.set(short, [...(byShortName.get(short) ?? []), tsName(message.path)])
  })
  enums.forEach((item) => {
    byFullName.set(item.path.join('.'), tsName(item.path))
    const short = item.path[item.path.length - 1]
    byShortName.set(short, [...(byShortName.get(short) ?? []), tsName(item.path)])
  })

  const resolveType = (rawType: string, scope: string[] = []): { code: string; isMessage: boolean } => {
    const type = rawType.replace(/^\./, '')
    if (type === 'map') return { code: 'unknown', isMessage: false }
    if (SCALARS[type]) {
      if (INT64_TYPES.has(type) && options.int64AsString) return { code: 'string', isMessage: false }
      return { code: SCALARS[type], isMessage: false }
    }
    if (WELL_KNOWN[type]) return { code: WELL_KNOWN[type], isMessage: false }
    // 相对引用（不带点）按 protobuf 词法作用域由内向外查找：Bar 内引用 Foo 优先命中 Bar.Foo
    if (!type.includes('.')) {
      for (let depth = scope.length; depth > 0; depth -= 1) {
        const candidate = [...scope.slice(0, depth), type].join('.')
        if (byFullName.has(candidate)) return { code: byFullName.get(candidate)!, isMessage: true }
      }
    }
    if (byFullName.has(type)) {
      const name = byFullName.get(type)!
      return { code: name, isMessage: true }
    }
    const short = type.split('.').pop() ?? type
    const candidates = byShortName.get(short)
    if (candidates && candidates.length === 1) return { code: candidates[0], isMessage: true }
    if (candidates && candidates.length > 1) {
      warnings.push(`类型「${type}」有多个同名定义（${candidates.join('、')}），已取第一个`)
      return { code: candidates[0], isMessage: true }
    }
    warnings.push(`类型「${type}」没有在文件里定义（可能是跨文件引用），已生成 unknown`)
    return { code: 'unknown', isMessage: false }
  }

  const blocks: string[] = []

  enums.forEach((item) => {
    const name = tsName(item.path)
    if (options.enumStyle === 'enum') {
      const lines = item.values.map((value) => `  ${value.name} = ${value.value},`)
      blocks.push(`export enum ${name} {\n${lines.join('\n')}\n}`)
    } else {
      const lines = item.values.map((value) => `  | '${value.name}'`)
      blocks.push(`export type ${name} =\n${lines.join('\n')}`)
    }
  })

  messages.forEach((message) => {
    const name = tsName(message.path)
    const lines: string[] = []
    const seen = new Set<string>()
    message.fields.forEach((field) => {
      const key = options.camelCase ? camel(field.name) : field.name
      if (seen.has(key)) {
        warnings.push(`${message.path.join('.')} 里字段「${key}」重复，已略去后面出现的定义`)
        return
      }
      seen.add(key)

      let baseType: string
      let isMessage = false
      if (field.type === 'map') {
        const keyType = field.mapKey && /int|fixed|sfixed/.test(field.mapKey) ? 'number' : 'string'
        const value = resolveType(field.mapValue ?? 'string', message.path)
        baseType = `Record<${keyType}, ${value.code}>`
      } else {
        const resolved = resolveType(field.type, message.path)
        baseType = resolved.code
        isMessage = resolved.isMessage
      }

      let typeCode = field.repeated ? `Array<${baseType}>` : baseType
      const optional = field.optional || Boolean(field.oneof) || (isMessage && !field.repeated)
      if (optional) typeCode = `${typeCode} | undefined`
      const keyCode = /^[A-Za-z_$][\w$]*$/.test(key) ? key : `'${key}'`
      lines.push(`  ${keyCode}${optional ? '?' : ''}: ${typeCode}`)
    })
    const comment = message.path.length > 1 ? `/** 嵌套定义：${message.path.join('.')} */\n` : ''
    blocks.push(`${comment}export interface ${name} {\n${lines.join('\n')}${lines.length ? '\n' : ''}}`)
  })

  const header = [
    `// 由 ${packageName || 'protobuf'} 定义生成（${syntax}），仅包含类型声明`,
    `// 生成方式：ToolHub「Protobuf 转 TS」`,
    '',
  ].join('\n')

  return {
    code: `${header}${blocks.join('\n\n')}\n`,
    messages: messages.length,
    enums: enums.length,
    warnings: [...new Set(warnings)],
    syntax,
    packageName,
  }
}

