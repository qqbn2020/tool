/**
 * 嵌套查询串 ⇄ JSON：
 * 支持 a[0][b]=1、a.b.0=1、items[][id]=2、a=1&a=2 这几种常见写法。
 */

export interface NestedPair {
  name: string
  value: string
}

export interface ParseNestedResult {
  value: Record<string, unknown>
  pairs: NestedPair[]
  warnings: string[]
}

export interface StringifyNestedResult {
  query: string
  pairs: NestedPair[]
  warnings: string[]
}

const LIMIT_PAIRS = 2000
const LIMIT_DEPTH = 20

const decode = (value: string): string => {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '))
  } catch {
    return value
  }
}

const encode = (value: string): string => encodeURIComponent(value)

/** 把 a[0][b] / a.b.0 / a[] 拆成路径段；空字符串表示「数组追加」 */
export function keyToPath(raw: string): string[] {
  const segments: string[] = []
  let buffer = ''
  let index = 0
  while (index < raw.length) {
    const char = raw[index]
    if (char === '[') {
      if (buffer) {
        segments.push(buffer)
        buffer = ''
      }
      const end = raw.indexOf(']', index)
      if (end === -1) {
        buffer += char
        index += 1
        continue
      }
      segments.push(raw.slice(index + 1, end))
      index = end + 1
      continue
    }
    if (char === '.') {
      if (buffer) {
        segments.push(buffer)
        buffer = ''
      }
      index += 1
      continue
    }
    buffer += char
    index += 1
  }
  if (buffer) segments.push(buffer)
  return segments
}

export function parseNestedQuery(input: string): ParseNestedResult {
  const text = input.trim().replace(/^[^?#]*\?/, '')
  if (!text) throw new Error('查询串是空的')
  const rawPairs = text
    .split('&')
    .map((part) => part.trim())
    .filter(Boolean)
  if (rawPairs.length > LIMIT_PAIRS) throw new Error('参数超过 ' + LIMIT_PAIRS + ' 个，请分批处理')

  const root: Record<string, unknown> = {}
  const pairs: NestedPair[] = []
  const warnings: string[] = []

  const assign = (node: unknown, key: string, value: string) => {
    if (Array.isArray(node)) {
      if (key === '') {
        node.push(value)
        return
      }
      const index = Number(key)
      if (!Number.isInteger(index) || index < 0) {
        warnings.push('「' + key + '」写在数组上却不是下标，已忽略')
        return
      }
      if (index > 10000) {
        warnings.push('下标 ' + key + ' 过大，已忽略')
        return
      }
      if (node[index] === undefined) node[index] = value
      else if (Array.isArray(node[index])) (node[index] as string[]).push(value)
      else node[index] = [node[index], value] as unknown
      return
    }
    const holder = node as Record<string, unknown>
    if (holder[key] === undefined) {
      holder[key] = value
      return
    }
    if (Array.isArray(holder[key]) && !key.match(/^\d+$/)) {
      ;(holder[key] as string[]).push(value)
      return
    }
    holder[key] = [holder[key], value] as unknown
  }

  const makeChild = (nextSegment: string): unknown =>
    nextSegment === '' || /^\d+$/.test(nextSegment) ? [] : {}

  rawPairs.forEach((rawPair) => {
    const eq = rawPair.indexOf('=')
    const rawKey = eq === -1 ? rawPair : rawPair.slice(0, eq)
    const rawValue = eq === -1 ? '' : rawPair.slice(eq + 1)
    const name = decode(rawKey)
    const value = decode(rawValue)
    const path = keyToPath(name)
    if (!path.length) {
      warnings.push('忽略没有参数名的片段：「' + rawPair.slice(0, 40) + '」')
      return
    }
    if (path.length > LIMIT_DEPTH) {
      warnings.push('参数层级超过 ' + LIMIT_DEPTH + ' 层，已忽略：' + name)
      return
    }
    pairs.push({ name, value })
    let node: unknown = root
    for (let i = 0; i < path.length - 1; i += 1) {
      const segment = path[i] as string
      const next = path[i + 1] as string
      if (Array.isArray(node)) {
        if (segment === '') {
          const child = makeChild(next)
          node.push(child)
          node = child
          continue
        }
        const index = Number(segment)
        if (!Number.isInteger(index) || index < 0) {
          warnings.push('数组下标不合法：“' + segment + '”，该参数已忽略')
          return
        }
        if (node[index] === undefined) node[index] = makeChild(next)
        node = node[index]
        continue
      }
      const holder = node as Record<string, unknown>
      if (holder[segment] === undefined || typeof holder[segment] !== 'object' || holder[segment] === null) {
        holder[segment] = makeChild(next)
      }
      node = holder[segment]
    }
    assign(node, path[path.length - 1] as string, value)
  })

  if (!pairs.length) throw new Error('没有解析出任何参数')
  return { value: root, pairs, warnings: [...new Set(warnings)] }
}

const joinPath = (path: string[], bracket: boolean): string => {
  let out = ''
  path.forEach((segment, index) => {
    if (index === 0) {
      out = segment
      return
    }
    if (bracket) out += '[' + segment + ']'
    else out += '.' + segment
  })
  return out
}

export function stringifyNestedQuery(
  input: string,
  options: { bracket: boolean; encodeValue: boolean; skipEmpty: boolean },
): StringifyNestedResult {
  if (!input.trim()) throw new Error('JSON 是空的')
  let parsed: unknown
  try {
    parsed = JSON.parse(input)
  } catch (err) {
    throw new Error('JSON 解析失败：' + (err instanceof Error ? err.message : '格式错误'))
  }
  if (parsed === null || typeof parsed !== 'object') throw new Error('顶层必须是对象或数组')

  const pairs: NestedPair[] = []
  const warnings: string[] = []
  let count = 0

  const walk = (value: unknown, path: string[], depth: number) => {
    if (depth > LIMIT_DEPTH) {
      warnings.push('嵌套超过 ' + LIMIT_DEPTH + ' 层，已跳过：' + joinPath(path, options.bracket))
      return
    }
    if (count > LIMIT_PAIRS) return
    if (Array.isArray(value)) {
      if (!value.length) {
        warnings.push('空数组已跳过：' + joinPath(path, options.bracket))
        return
      }
      value.forEach((item, index) => walk(item, [...path, String(index)], depth + 1))
      return
    }
    if (value !== null && typeof value === 'object') {
      const entries = Object.entries(value as Record<string, unknown>)
      if (!entries.length) {
        warnings.push('空对象已跳过：' + joinPath(path, options.bracket))
        return
      }
      entries.forEach(([key, item]) => walk(item, [...path, key], depth + 1))
      return
    }
    if (value === null) {
      warnings.push('null 会写成空值：' + joinPath(path, options.bracket))
    } else if (typeof value === 'object') {
      warnings.push('不支持的值已跳过：' + joinPath(path, options.bracket))
    }
    const text = value === null || value === undefined ? '' : String(value)
    if (options.skipEmpty && text === '') return
    count += 1
    pairs.push({ name: joinPath(path, options.bracket), value: text })
  }

  if (Array.isArray(parsed)) {
    parsed.forEach((item, index) => walk(item, [String(index)], 1))
  } else {
    Object.entries(parsed as Record<string, unknown>).forEach(([key, value]) => walk(value, [key], 1))
  }

  if (!pairs.length) throw new Error('没有可输出的参数（可能全是空对象或空数组）')

  const query = pairs
    .map((pair) => (options.encodeValue ? encode(pair.name) + '=' + encode(pair.value) : pair.name + '=' + pair.value))
    .join('&')

  return { query, pairs, warnings: [...new Set(warnings)].slice(0, 20) }
}
