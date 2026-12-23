/**
 * JSON5 / JSONC 宽松 JSON → 严格 JSON。
 * 自带手写词法+语法分析，不依赖 eval / Function，避免执行任意代码。
 */

export interface Json5Edit {
  line: number
  kind: string
  detail: string
}

export interface Json5Result {
  value: unknown
  /** 严格 JSON（2 空格缩进） */
  pretty: string
  /** 严格 JSON（压缩） */
  minified: string
  edits: Json5Edit[]
  warnings: string[]
  stats: { bytes: number; outBytes: number; comments: number; edits: number }
}

type TokenKind = 'punct' | 'string' | 'number' | 'word' | 'eof'

interface Token {
  kind: TokenKind
  value: string
  line: number
  /** 字符串已解码的真实值 */
  decoded?: string
  /** 数字已解析的值 */
  num?: number
  /** 单词的原始小写形式 */
  word?: string
}

const lineOf = (text: string, index: number): number => {
  let line = 1
  for (let i = 0; i < index && i < text.length; i += 1) if (text.charCodeAt(i) === 10) line += 1
  return line
}

class Lexer {
  text: string
  pos = 0
  tokens: Token[] = []
  edits: Json5Edit[] = []
  comments = 0

  constructor(text: string) {
    this.text = text
  }

  error(message: string, index = this.pos): never {
    throw new Error('第 ' + lineOf(this.text, index) + ' 行：' + message)
  }

  push(token: Token) {
    this.tokens.push(token)
  }

  skipSpace() {
    const text = this.text
    while (this.pos < text.length) {
      const char = text[this.pos]
      if (char === ' ' || char === '\t' || char === '\n' || char === '\r' || char === '\f' || char === '\v' || char === '\u00a0' || char === '\ufeff') {
        this.pos += 1
        continue
      }
      if (char === '/' && text[this.pos + 1] === '/') {
        const start = this.pos
        while (this.pos < text.length && text[this.pos] !== '\n') this.pos += 1
        this.comments += 1
        this.edits.push({ line: lineOf(text, start), kind: '删除注释', detail: text.slice(start, this.pos).trim().slice(0, 60) })
        continue
      }
      if (char === '/' && text[this.pos + 1] === '*') {
        const start = this.pos
        const end = text.indexOf('*/', this.pos + 2)
        if (end === -1) this.error('块注释没有闭合', start)
        this.pos = end + 2
        this.comments += 1
        this.edits.push({ line: lineOf(text, start), kind: '删除注释', detail: text.slice(start + 2, end).trim().split('\n')[0].slice(0, 60) })
        continue
      }
      break
    }
  }

  readString() {
    const text = this.text
    const quote = text[this.pos]
    const start = this.pos
    this.pos += 1
    let out = ''
    while (this.pos < text.length) {
      const char = text[this.pos]
      if (char === quote) {
        this.pos += 1
        if (quote === "'") this.edits.push({ line: lineOf(text, start), kind: '单引号改双引号', detail: out.slice(0, 40) })
        this.push({ kind: 'string', value: text.slice(start, this.pos), line: lineOf(text, start), decoded: out })
        return
      }
      if (char === '\n') this.error('字符串里不能直接换行（用 \\n）', this.pos)
      if (char !== '\\') {
        out += char
        this.pos += 1
        continue
      }
      const next = text[this.pos + 1]
      this.pos += 2
      switch (next) {
        case 'n': out += '\n'; break
        case 't': out += '\t'; break
        case 'r': out += '\r'; break
        case 'b': out += '\b'; break
        case 'f': out += '\f'; break
        case 'v': out += '\v'; break
        case '0': out += '\u0000'; break
        case "'": out += "'"; break
        case '"': out += '"'; break
        case '\\': out += '\\'; break
        case '/': out += '/'; break
        case '\n': break
        case '\r': if (text[this.pos] === '\n') this.pos += 1; break
        case 'x': {
          const hex = text.slice(this.pos, this.pos + 2)
          if (!/^[0-9a-fA-F]{2}$/.test(hex)) this.error('\\x 后面需要两位十六进制', this.pos)
          out += String.fromCharCode(parseInt(hex, 16))
          this.pos += 2
          break
        }
        case 'u': {
          if (text[this.pos] === '{') {
            const end = text.indexOf('}', this.pos)
            if (end === -1) this.error('\\u{ 没有闭合', this.pos)
            const code = parseInt(text.slice(this.pos + 1, end), 16)
            if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) this.error('\\u{...} 码点越界', this.pos)
            out += String.fromCodePoint(code)
            this.pos = end + 1
          } else {
            const hex = text.slice(this.pos, this.pos + 4)
            if (!/^[0-9a-fA-F]{4}$/.test(hex)) this.error('\\u 后面需要四位十六进制', this.pos)
            out += String.fromCharCode(parseInt(hex, 16))
            this.pos += 4
          }
          break
        }
        default:
          this.error('无法识别的转义 \\' + String(next ?? ''), this.pos - 2)
      }
    }
    this.error('字符串没有闭合', start)
  }

  readNumber() {
    const text = this.text
    const start = this.pos
    let raw = ''
    if (text[this.pos] === '+' || text[this.pos] === '-') {
      raw += text[this.pos]
      this.pos += 1
    }
    const unsigned = text.slice(this.pos)
    const special = unsigned.match(/^(Infinity|NaN)/)
    if (special) {
      raw += special[0]
      this.pos += special[0].length
      const negative = raw.startsWith('-')
      const value = special[0] === 'NaN' ? NaN : negative ? -Infinity : Infinity
      this.edits.push({ line: lineOf(text, start), kind: '特殊数值改成 null', detail: raw })
      this.push({ kind: 'number', value: raw, line: lineOf(text, start), num: value })
      return
    }
    if (/^0[xX]/.test(unsigned)) {
      const match = unsigned.match(/^0[xX][0-9a-fA-F]+/)
      if (!match) this.error('十六进制数字缺少内容', start)
      raw += match[0]
      this.pos += match[0].length
      const value = Number(raw)
      this.edits.push({ line: lineOf(text, start), kind: '十六进制转十进制', detail: raw + ' → ' + value })
      this.push({ kind: 'number', value: raw, line: lineOf(text, start), num: value })
      return
    }
    const match = unsigned.match(/^(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?/)
    if (!match) this.error('数字格式不正确', start)
    raw += match[0]
    this.pos += match[0].length
    const value = Number(raw)
    if (!Number.isFinite(value)) this.error('数字超出范围：' + raw, start)
    if (raw.startsWith('+')) this.edits.push({ line: lineOf(text, start), kind: '去掉前置 +', detail: raw })
    else if (/^[-+]?\.|\.\s*$/.test(raw) || /\.$/.test(raw)) this.edits.push({ line: lineOf(text, start), kind: '规范小数写法', detail: raw })
    this.push({ kind: 'number', value: raw, line: lineOf(text, start), num: value })
  }

  readWord() {
    const text = this.text
    const start = this.pos
    const match = text.slice(this.pos).match(/^[A-Za-z_$][A-Za-z0-9_$]*/)
    if (!match) this.error('无法识别的字符 “' + text[this.pos] + '”')
    this.pos += match[0].length
    this.push({ kind: 'word', value: match[0], line: lineOf(text, start), word: match[0] })
  }

  tokenize() {
    const text = this.text
    while (this.pos < text.length) {
      this.skipSpace()
      if (this.pos >= text.length) break
      const char = text[this.pos]
      if (char === '"' || char === "'") {
        this.readString()
        continue
      }
      if (char === '{' || char === '}' || char === '[' || char === ']' || char === ':' || char === ',') {
        this.push({ kind: 'punct', value: char, line: lineOf(text, this.pos) })
        this.pos += 1
        continue
      }
      if (char === '+' || char === '-' || char === '.' || (char >= '0' && char <= '9')) {
        this.readNumber()
        continue
      }
      if (/[A-Za-z_$]/.test(char)) {
        this.readWord()
        continue
      }
      this.error('无法识别的字符 “' + char + '”')
    }
    this.push({ kind: 'eof', value: '', line: lineOf(text, this.pos) })
    return this.tokens
  }
}

class Parser {
  tokens: Token[]
  index = 0
  edits: Json5Edit[]
  warnings: string[]

  constructor(tokens: Token[], edits: Json5Edit[]) {
    this.tokens = tokens
    this.edits = edits
    this.warnings = []
  }

  peek(): Token {
    return this.tokens[Math.min(this.index, this.tokens.length - 1)] as Token
  }

  next(): Token {
    const token = this.peek()
    this.index += 1
    return token
  }

  expect(value: string) {
    const token = this.peek()
    if (token.kind !== 'punct' || token.value !== value) {
      throw new Error('第 ' + token.line + ' 行：期望 “' + value + '”，实际是 “' + (token.value || '结尾') + '”')
    }
    this.index += 1
  }

  parseValue(): unknown {
    const token = this.peek()
    if (token.kind === 'punct') {
      if (token.value === '{') return this.parseObject()
      if (token.value === '[') return this.parseArray()
      throw new Error('第 ' + token.line + ' 行：这里不该出现 “' + token.value + '”')
    }
    if (token.kind === 'string') {
      this.index += 1
      return token.decoded ?? ''
    }
    if (token.kind === 'number') {
      this.index += 1
      const num = token.num ?? 0
      if (!Number.isFinite(num)) {
        this.warnings.push('第 ' + token.line + ' 行的 ' + token.value + ' 已替换为 null')
      }
      return num
    }
    if (token.kind === 'word') {
      this.index += 1
      const word = token.value
      switch (word) {
        case 'true': return true
        case 'false': return false
        case 'null': return null
        case 'Infinity':
        case 'NaN':
          this.edits.push({ line: token.line, kind: word + ' 改成 null', detail: '严格 JSON 不支持 ' + word })
          this.warnings.push('第 ' + token.line + ' 行的 ' + word + ' 已替换为 null')
          return null
        default:
          throw new Error('第 ' + token.line + ' 行：未加引号的 “' + word + '” 不是合法值（是不是想写字符串？）')
      }
    }
    throw new Error('第 ' + token.line + ' 行：内容不完整')
  }

  parseArray(): unknown[] {
    this.expect('[')
    const out: unknown[] = []
    while (true) {
      const token = this.peek()
      if (token.kind === 'punct' && token.value === ']') {
        this.index += 1
        return out
      }
      if (token.kind === 'punct' && token.value === ',') {
        this.next()
        this.edits.push({ line: token.line, kind: '删除多余逗号', detail: '数组里的空位' })
        continue
      }
      out.push(this.parseValue())
      const after = this.peek()
      if (after.kind === 'punct' && after.value === ',') {
        this.next()
        continue
      }
      if (after.kind === 'punct' && after.value === ']') {
        this.index += 1
        return out
      }
      throw new Error('第 ' + after.line + ' 行：数组里缺少逗号或右括号')
    }
  }

  parseObject(): Record<string, unknown> {
    this.expect('{')
    const out: Record<string, unknown> = {}
    const seen = new Set<string>()
    while (true) {
      const token = this.peek()
      if (token.kind === 'punct' && token.value === '}') {
        this.index += 1
        return out
      }
      let key: string
      if (token.kind === 'string') {
        this.next()
        key = token.decoded ?? ''
      } else if (token.kind === 'word') {
        this.next()
        key = token.value
        this.edits.push({ line: token.line, kind: '裸 key 加引号', detail: key })
      } else if (token.kind === 'number') {
        this.next()
        key = String(token.num ?? 0)
        this.edits.push({ line: token.line, kind: '数字 key 加引号', detail: key })
      } else {
        throw new Error('第 ' + token.line + ' 行：对象的 key 不合法')
      }
      if (seen.has(key)) this.warnings.push('第 ' + token.line + ' 行：重复的 key “' + key + '”，保留最后一个（JSON.parse 也是这个行为）')
      seen.add(key)
      const colon = this.peek()
      if (colon.kind === 'punct' && colon.value === ':') this.next()
      else this.edits.push({ line: colon.line, kind: '补全冒号', detail: key })
      out[key] = this.parseValue()
      const after = this.peek()
      if (after.kind === 'punct' && after.value === ',') {
        this.next()
        continue
      }
      if (after.kind === 'punct' && after.value === '}') {
        this.index += 1
        return out
      }
      throw new Error('第 ' + after.line + ' 行：对象里缺少逗号或右括号')
    }
  }

  parseRoot(): unknown {
    const value = this.parseValue()
    const token = this.peek()
    if (token.kind !== 'eof') throw new Error('第 ' + token.line + ' 行：JSON 结束后还有多余内容')
    return value
  }
}

export function normalizeJson5(input: string): Json5Result {
  if (!input.trim()) throw new Error('内容是空的')
  const lexer = new Lexer(input)
  const tokens = lexer.tokenize()
  const parser = new Parser(tokens, lexer.edits)
  const value = parser.parseRoot()
  const pretty = JSON.stringify(value, null, 2)
  if (pretty === undefined) throw new Error('顶层值无法序列化为 JSON（可能是 undefined 或函数）')
  const minified = JSON.stringify(value)
  const warnings = [...new Set(parser.warnings)]
  if (lexer.edits.some((edit) => edit.kind === '删除注释')) {
    warnings.push('注释已全部删除，严格 JSON 无法保留注释')
  }
  return {
    value,
    pretty,
    minified,
    edits: lexer.edits,
    warnings,
    stats: {
      bytes: new TextEncoder().encode(input).length,
      outBytes: new TextEncoder().encode(pretty).length,
      comments: lexer.comments,
      edits: lexer.edits.length,
    },
  }
}
