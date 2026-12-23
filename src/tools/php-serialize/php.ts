/**
 * PHP serialize / unserialize 的纯 JS 实现（够用且严格）：
 * 支持 N; b:; i:; d:; s:; a:; O:; E:，字符串长度一律按 UTF-8 字节计算（和 PHP 一致）。
 * 不支持引用（R/r）与自定义序列化（C:），遇到会明确报错，避免给出错值。
 */

const MAX_DEPTH = 200
const MAX_ITEMS = 200_000

class PhpParseError extends Error {
  position: number
  constructor(message: string, position: number) {
    super(`${message}（位置 ${position}）`)
    this.position = position
  }
}

export function phpUnserialize(input: string): unknown {
  const bytes = new TextEncoder().encode(input)
  const decoder = new TextDecoder('utf-8')
  let pos = 0
  let parsedItems = 0

  const fail = (message: string): never => {
    throw new PhpParseError(message, pos)
  }

  const expect = (char: string) => {
    if (pos >= bytes.length) fail(`数据在期待「${char}」时意外结束`)
    if (bytes[pos] !== char.charCodeAt(0)) {
      fail(`期望「${char}」但读到「${String.fromCharCode(bytes[pos])}」`)
    }
    pos += 1
  }

  const readNumberText = () => {
    const start = pos
    if (bytes[pos] === 0x2d) pos += 1
    while (pos < bytes.length) {
      const code = bytes[pos]
      if ((code >= 0x30 && code <= 0x39) || code === 0x2e || code === 0x45 || code === 0x65 || code === 0x2b) pos += 1
      else break
    }
    if (pos === start) fail('这里应该是一个数字')
    return decoder.decode(bytes.subarray(start, pos))
  }

  const readInt = () => {
    expect(':')
    const text = readNumberText()
    const value = Number(text)
    if (!Number.isFinite(value)) fail(`整数格式非法：${text}`)
    return value
  }

  const readCount = () => {
    expect(':')
    const text = readNumberText()
    const value = Number(text)
    if (!Number.isInteger(value) || value < 0 || value > MAX_ITEMS) fail(`元素数量非法：${text}`)
    expect(':')
    return value
  }

  const readQuotedBytes = () => {
    const lengthText = readNumberText()
    const length = Number(lengthText)
    if (!Number.isInteger(length) || length < 0 || length > bytes.length) fail(`字符串长度非法：${lengthText}`)
    expect(':')
    expect('"')
    if (pos + length > bytes.length) fail('字符串内容被截断')
    const slice = bytes.subarray(pos, pos + length)
    pos += length
    expect('"')
    return decoder.decode(slice)
  }

  const isSequentialIntKeys = (keys: unknown[]) =>
    keys.every((key, index) => key === index)

  const parseArrayBody = (count: number) => {
    expect('{')
    const entries: Array<[unknown, unknown]> = []
    for (let i = 0; i < count; i++) {
      const key = parseValue(0)
      if (typeof key !== 'string' && typeof key !== 'number') fail('数组键只能是整数或字符串')
      const value = parseValue(0)
      entries.push([key, value])
    }
    expect('}')
    return entries
  }

  const entriesToJs = (entries: Array<[unknown, unknown]>) => {
    const keys = entries.map(([key]) => key)
    if (isSequentialIntKeys(keys)) return entries.map(([, value]) => value)
    const object: Record<string, unknown> = {}
    entries.forEach(([key, value]) => {
      object[String(key)] = value
    })
    return object
  }

  function parseValue(depth: number): unknown {
    if (depth > MAX_DEPTH) fail('嵌套层数过深，疑似异常数据')
    parsedItems += 1
    if (parsedItems > MAX_ITEMS) fail('元素总数过多，已中止解析')
    const code = bytes[pos]
    if (code === undefined) return fail('数据意外结束')

    switch (String.fromCharCode(code)) {
      case 'N':
        expect('N')
        expect(';')
        return null
      case 'b': {
        expect('b')
        expect(':')
        const value = readNumberText()
        expect(';')
        if (value !== '0' && value !== '1') fail(`布尔值只能是 0 或 1，实际 ${value}`)
        return value === '1'
      }
      case 'i': {
        expect('i')
        const value = readInt()
        expect(';')
        return value
      }
      case 'd': {
        expect('d')
        expect(':')
        const start = pos
        while (pos < bytes.length && bytes[pos] !== 0x3b) pos += 1
        const raw = decoder.decode(bytes.subarray(start, pos))
        expect(';')
        if (raw === 'NAN') return Number.NaN
        if (raw === 'INF') return Number.POSITIVE_INFINITY
        if (raw === '-INF') return Number.NEGATIVE_INFINITY
        const value = Number(raw)
        if (Number.isNaN(value)) fail(`浮点数格式非法：${raw}`)
        return value
      }
      case 's': {
        expect('s')
        expect(':')
        const text = readQuotedBytes()
        expect(';')
        return text
      }
      case 'a': {
        expect('a')
        const count = readCount()
        const entries = parseArrayBody(count)
        return entriesToJs(entries)
      }
      case 'O': {
        expect('O')
        expect(':')
        const className = readQuotedBytes()
        const count = readCount()
        const entries = parseArrayBody(count)
        const object = entriesToJs(entries)
        if (object && typeof object === 'object' && !Array.isArray(object)) {
          return { __class: className, ...(object as Record<string, unknown>) }
        }
        return { __class: className, value: object }
      }
      case 'E': {
        expect('E')
        expect(':')
        const text = readQuotedBytes()
        expect(';')
        return text
      }
      case 'C':
        return fail('不支持自定义序列化（C:），通常是实现了 Serializable 接口的对象')
      case 'R':
      case 'r':
        return fail('不支持 PHP 引用（R/r），请先在 PHP 里展开引用再导出')
      default:
        return fail(`无法识别的类型标记「${String.fromCharCode(code)}」`)
    }
  }

  const value = parseValue(0)
  if (pos < bytes.length) {
    const rest = decoder.decode(bytes.subarray(pos)).trim()
    if (rest) throw new PhpParseError(`解析完成但还有多余内容：${rest.slice(0, 40)}`, pos)
  }
  return value
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const INT64_LIMIT = 9_223_372_036_854_775_808

/** 复刻 PHP(serialize_precision=-1) 的浮点输出：指数 >= 17 或 <= -5 时用科学计数法，且尾数至少一位小数 */
const phpFloatText = (value: number): string => {
  const sign = value < 0 || Object.is(value, -0) ? '-' : ''
  const abs = Math.abs(value)
  if (abs === 0) return sign ? '-0' : '0'

  // 从最短往返表示里取出有效数字与十进制指数
  const shortest = String(abs)
  let digits = ''
  let exp10 = 0
  if (shortest.includes('e')) {
    const [mantissa, exponent] = shortest.split('e')
    const parts = mantissa.split('.')
    digits = (parts[0] + (parts[1] ?? '')).replace(/^0+/, '') || '0'
    exp10 = Number(exponent) + (parts[0].replace(/^0+/, '').length || 1) - 1
  } else if (shortest.includes('.')) {
    const [intPart, fracPart] = shortest.split('.')
    if (intPart !== '0') {
      digits = (intPart + fracPart).replace(/^0+/, '')
      exp10 = intPart.length - 1
    } else {
      const leadingZeros = (fracPart.match(/^0*/) ?? [''])[0].length
      digits = fracPart.slice(leadingZeros).replace(/0+$/, '')
      exp10 = -(leadingZeros + 1)
    }
  } else {
    digits = shortest.replace(/0+$/, '')
    exp10 = shortest.length - 1
  }

  if (!digits) return sign ? '-0' : '0'

  if (exp10 >= 17 || exp10 <= -5) {
    const rest = digits.slice(1).replace(/0+$/, '')
    const mantissa = `${digits[0]}.${rest || '0'}`
    return `${sign}${mantissa}E${exp10 >= 0 ? '+' : ''}${exp10}`
  }

  if (exp10 >= 0) {
    const intLength = exp10 + 1
    const intPart = digits.slice(0, intLength).padEnd(intLength, '0')
    const fracPart = digits.slice(intLength)
    return `${sign}${intPart}${fracPart ? `.${fracPart}` : ''}`
  }
  return `${sign}0.${'0'.repeat(-exp10 - 1)}${digits}`
}

export function phpSerialize(value: unknown): string {
  const seen = new WeakSet<object>()

  const encode = (input: unknown, depth: number): string => {
    if (depth > MAX_DEPTH) throw new Error('嵌套层数过深（超过 200 层），已中止序列化')
    if (input === null || input === undefined) return 'N;'
    if (typeof input === 'boolean') return `b:${input ? 1 : 0};`
    if (typeof input === 'number') {
      if (Number.isNaN(input)) return 'd:NAN;'
      if (input === Infinity) return 'd:INF;'
      if (input === -Infinity) return 'd:-INF;'
      if (Number.isInteger(input) && Math.abs(input) < INT64_LIMIT) return `i:${BigInt(input).toString()};`
      return `d:${phpFloatText(input)};`
    }
    if (typeof input === 'bigint') {
      const text = input.toString()
      const inRange = BigInt(text) < BigInt(INT64_LIMIT) && BigInt(text) > -BigInt(INT64_LIMIT)
      if (inRange) return `i:${text};`
      return `s:${new TextEncoder().encode(text).length}:"${text}";`
    }
    if (typeof input === 'string') {
      const bytes = new TextEncoder().encode(input).length
      return `s:${bytes}:"${input}";`
    }
    if (typeof input !== 'object') return `s:${String(input).length}:"${String(input)}";`

    if (seen.has(input as object)) throw new Error('存在循环引用，PHP serialize 无法表达')
    seen.add(input as object)
    try {
      if (Array.isArray(input)) {
        const parts = input.map((item, index) => `i:${index};${encode(item, depth + 1)}`)
        return `a:${input.length}:{${parts.join('')}}`
      }
      const entries = Object.entries(input as Record<string, unknown>)
      const parts = entries.map(([key, item]) => {
        const keyCode = /^-?\d+$/.test(key) && Number.isSafeInteger(Number(key)) ? `i:${Number(key)};` : `s:${new TextEncoder().encode(key).length}:"${key}";`
        return `${keyCode}${encode(item, depth + 1)}`
      })
      return `a:${entries.length}:{${parts.join('')}}`
    } finally {
      seen.delete(input as object)
    }
  }

  return encode(value, 0)
}

export interface PhpDecodeResult {
  value: unknown
  type: string
  itemCount: number
}

export function summarizePhpValue(value: unknown): PhpDecodeResult {
  const countItems = (input: unknown, depth = 0): number => {
    if (depth > 20) return 0
    if (Array.isArray(input)) return input.length + input.reduce<number>((sum, item) => sum + countItems(item, depth + 1), 0)
    if (isPlainObject(input)) {
      const entries = Object.entries(input).filter(([key]) => key !== '__class')
      return entries.length + entries.reduce<number>((sum, [, item]) => sum + countItems(item, depth + 1), 0)
    }
    return 0
  }
  const type = value === null ? 'null' : Array.isArray(value) ? 'array' : isPlainObject(value) ? (typeof value.__class === 'string' ? `object(${value.__class})` : 'object') : typeof value
  return { value, type, itemCount: countItems(value) }
}
