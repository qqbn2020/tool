/**
 * SQL 占位符风格互转：? / :name / $1 / @p1。
 * 用词法扫描跳过字符串、引号标识符、注释与 $tag$ 字符串，避免误伤里面的问号。
 */

export type PlaceholderStyle = '?' | ':name' | '$n' | '@pn'

export interface SqlSegment {
  kind: 'sql' | 'placeholder'
  text: string
  /** 占位符原始写法 */
  raw?: string
  /** 占位符名字（:name / @name 时有） */
  name?: string
}

export interface SqlParam {
  index: number
  placeholder: string
  name: string
}

export interface SqlConvertResult {
  sql: string
  params: SqlParam[]
  segments: SqlSegment[]
  sourceStyle: PlaceholderStyle
  targetStyle: PlaceholderStyle
  warnings: string[]
}

const STYLE_LABEL: Record<PlaceholderStyle, string> = {
  '?': '? 位置参数（PDO / mysql2 / SQLite）',
  ':name': ':name 命名参数（PDO / Oracle / SQLAlchemy）',
  $n: '$1 编号参数（PostgreSQL / pg）',
  '@pn': '@p1 变量参数（SQL Server / mssql）',
}

export const styleLabel = (style: PlaceholderStyle): string => STYLE_LABEL[style]

interface Token {
  kind: 'sql' | 'placeholder'
  text: string
  raw?: string
  name?: string
  style?: PlaceholderStyle
}

const isWordChar = (char: string): boolean => /[A-Za-z0-9_$]/.test(char)

export function scanSql(input: string): { tokens: Token[]; warnings: string[] } {
  const tokens: Token[] = []
  const warnings: string[] = []
  const text = input
  let buffer = ''
  let index = 0

  const flush = () => {
    if (buffer) {
      tokens.push({ kind: 'sql', text: buffer })
      buffer = ''
    }
  }

  while (index < text.length) {
    const char = text[index] as string
    const next = text[index + 1] ?? ''

    // 行注释 -- ... 与 # ...
    if ((char === '-' && next === '-') || char === '#') {
      const end = text.indexOf('\n', index)
      const stop = end === -1 ? text.length : end
      buffer += text.slice(index, stop)
      index = stop
      continue
    }
    // 块注释 /* ... */
    if (char === '/' && next === '*') {
      const end = text.indexOf('*/', index + 2)
      const stop = end === -1 ? text.length : end + 2
      if (end === -1) warnings.push('块注释没有闭合，已按到结尾处理')
      buffer += text.slice(index, stop)
      index = stop
      continue
    }
    // 单引号字符串，'' 表示转义
    if (char === "'") {
      let cursor = index + 1
      while (cursor < text.length) {
        if (text[cursor] === "'") {
          if (text[cursor + 1] === "'") {
            cursor += 2
            continue
          }
          cursor += 1
          break
        }
        if (text[cursor] === '\\' && text[cursor + 1] === "'") {
          cursor += 2
          continue
        }
        cursor += 1
      }
      if (cursor > text.length) warnings.push('字符串没有闭合')
      buffer += text.slice(index, cursor)
      index = cursor
      continue
    }
    // 双引号 / 反引号标识符
    if (char === '"' || char === '`') {
      const end = text.indexOf(char, index + 1)
      const stop = end === -1 ? text.length : end + 1
      if (end === -1) warnings.push('标识符引号没有闭合')
      buffer += text.slice(index, stop)
      index = stop
      continue
    }
    // $tag$ 美元引号字符串（只有带 tag 或 $$ 才判定，$1 属于占位符）
    if (char === '$') {
      const match = text.slice(index).match(/^\$([A-Za-z_][A-Za-z0-9_]*)?\$/)
      if (match) {
        const tag = match[0]
        const end = text.indexOf(tag, index + tag.length)
        const stop = end === -1 ? text.length : end + tag.length
        if (end === -1) warnings.push('美元引号字符串 ' + tag + ' 没有闭合')
        buffer += text.slice(index, stop)
        index = stop
        continue
      }
      const numMatch = text.slice(index).match(/^\$(\d+)/)
      if (numMatch && !isWordChar(text[index - 1] ?? '')) {
        flush()
        tokens.push({ kind: 'placeholder', text: numMatch[0], raw: numMatch[0], style: '$n' })
        index += numMatch[0].length
        continue
      }
    }
    // ? 占位符（排除 ?? / ?| / ?& 这类 jsonb 运算符）
    if (char === '?') {
      if (next === '?' || next === '|' || next === '&') {
        buffer += char
        index += 1
        continue
      }
      // 形如 data ? 'key'：前面是标识符/右括号，后面跟着引号或单词，判为 jsonb 运算符
      const before = buffer.replace(/\s+$/, '')
      const prevChar = before.slice(-1)
      let lookahead = index + 1
      while (lookahead < text.length && (text[lookahead] === ' ' || text[lookahead] === '\t')) lookahead += 1
      const nextChar = text[lookahead] ?? ''
      if (/[A-Za-z0-9_)\]}'"]/.test(prevChar) && /['"]/.test(nextChar)) {
        buffer += char
        warnings.push('第 ' + index + ' 个字符处的 “?” 看起来是 PostgreSQL jsonb 运算符，已按原样保留')
        index += 1
        continue
      }
      flush()
      tokens.push({ kind: 'placeholder', text: '?', raw: '?', style: '?' })
      index += 1
      continue
    }
    // :name 命名参数（排除 :: 类型转换）
    if (char === ':' && next !== ':' && /[A-Za-z_]/.test(next)) {
      const match = text.slice(index).match(/^:([A-Za-z_][A-Za-z0-9_]*)/)
      if (match) {
        flush()
        tokens.push({ kind: 'placeholder', text: match[0], raw: match[0], name: match[1] ?? '', style: ':name' })
        index += match[0].length
        continue
      }
    }
    if (char === ':' && next === ':') {
      buffer += '::'
      index += 2
      continue
    }
    // @name / @p1
    if (char === '@' && /[A-Za-z_]/.test(next)) {
      const match = text.slice(index).match(/^@([A-Za-z_][A-Za-z0-9_]*)/)
      if (match) {
        flush()
        tokens.push({ kind: 'placeholder', text: match[0], raw: match[0], name: match[1] ?? '', style: '@pn' })
        index += match[0].length
        continue
      }
    }
    buffer += char
    index += 1
  }
  flush()
  return { tokens, warnings }
}

const detectStyle = (tokens: Token[]): PlaceholderStyle | null => {
  const styles = tokens.filter((token) => token.kind === 'placeholder').map((token) => token.style)
  if (!styles.length) return null
  const first = styles[0] as PlaceholderStyle
  if (styles.some((style) => style !== first)) return 'mixed' as unknown as PlaceholderStyle
  return first
}

export function convertSql(input: string, target: PlaceholderStyle): SqlConvertResult {
  if (!input.trim()) throw new Error('SQL 是空的')
  if (input.length > 500000) throw new Error('SQL 超过 500KB，请分批处理')
  const { tokens, warnings } = scanSql(input)
  const placeholders = tokens.filter((token) => token.kind === 'placeholder')
  if (!placeholders.length) throw new Error('没有找到任何占位符（? :name $1 @p1）')
  const detected = detectStyle(tokens)
  if (detected === null) throw new Error('没有找到占位符')
  if ((detected as string) === 'mixed') {
    warnings.push('源 SQL 里混用了多种占位符风格，按出现顺序统一处理')
  }
  const sourceStyle: PlaceholderStyle = (detected as string) === 'mixed' ? ((placeholders[0]?.style ?? '?') as PlaceholderStyle) : detected

  const params: SqlParam[] = []
  const keyToIndex = new Map<string, number>()
  const segments: SqlSegment[] = []
  const namedTarget = target === ':name' || target === '@pn' || target === '$n'
  let counter = 0

  tokens.forEach((token) => {
    if (token.kind === 'sql') {
      segments.push({ kind: 'sql', text: token.text })
      return
    }
    counter += 1
    const key = token.name ? 'name:' + token.name : 'pos:' + counter
    let index: number
    const existing = namedTarget ? keyToIndex.get(key) : undefined
    if (existing !== undefined) {
      index = existing
    } else {
      index = params.length + 1
      keyToIndex.set(key, index)
      const baseName = token.name && /^[A-Za-z_][A-Za-z0-9_]*$/.test(token.name) ? token.name : 'p' + index
      const name = target === '?' || target === '$n' ? 'p' + index : baseName
      let rendered = '?'
      if (target === ':name') rendered = ':' + name
      else if (target === '$n') rendered = '$' + index
      else if (target === '@pn') rendered = '@' + name
      params.push({ index, placeholder: rendered, name })
      segments.push({ kind: 'placeholder', text: rendered, raw: token.raw, name })
      return
    }
    // 命名的目标风格可以复用同一个序号
    const reused = params.find((param) => param.index === index)
    segments.push({ kind: 'placeholder', text: reused?.placeholder ?? '?', raw: token.raw, name: reused?.name })
  })

  const sql = segments.map((segment) => segment.text).join('')
  if (sourceStyle !== target) {
    warnings.push('已从「' + STYLE_LABEL[sourceStyle] + '」转换为「' + STYLE_LABEL[target] + '」')
  }
  if (sourceStyle !== target && (sourceStyle === ':name' || sourceStyle === '@pn') && !namedTarget) {
    warnings.push('目标风格没有命名能力，同名参数会被拆成多个位置（绑定值需要重复传入）')
  }
  return { sql, params, segments, sourceStyle, targetStyle: target, warnings: [...new Set(warnings)] }
}
