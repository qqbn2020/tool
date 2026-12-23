/**
 * CSV → 多维结构：
 * 1) 表头即路径：`user.name`、`user.tags[0]`、`items[0].sku` 会展开成嵌套对象 / 数组；
 * 2) 按列分组：同一分组键的行合并成数组，或按某列的值作为对象的键。
 * 解析器自己实现，支持引号、转义引号、CRLF、BOM 与自动分隔符识别。
 */

export interface CsvTable {
  headers: string[]
  rows: string[][]
  delimiter: string
  warnings: string[]
}

export interface NestedOptions {
  coerce: boolean
  mode: 'paths' | 'group'
  groupColumn: string
  keyColumn: string
}

export interface NestedResult {
  value: unknown
  warnings: string[]
  stats: { rows: number; columns: number; depth: number; conflicts: number }
}

const DELIMITERS = [',', '\t', ';', '|']

const detectDelimiter = (text: string): string => {
  const firstLines = text.split(/\r?\n/).slice(0, 5).filter((line) => line.trim())
  let best = ','
  let bestScore = -1
  DELIMITERS.forEach((candidate) => {
    const counts = firstLines.map((line) => line.split(candidate).length - 1)
    const score = counts.length ? Math.min(...counts) : 0
    if (score > bestScore) {
      bestScore = score
      best = candidate
    }
  })
  return best
}

export function parseCsv(text: string, forcedDelimiter?: string): CsvTable {
  const warnings: string[] = []
  const clean = text.replace(/^\uFEFF/, '')
  if (!clean.trim()) throw new Error('CSV 内容为空')
  const delimiter = forcedDelimiter && forcedDelimiter !== 'auto' ? forcedDelimiter : detectDelimiter(clean)

  const records: string[][] = []
  let field = ''
  let row: string[] = []
  let inQuotes = false
  let index = 0

  while (index < clean.length) {
    const char = clean[index]
    if (inQuotes) {
      if (char === '"') {
        if (clean[index + 1] === '"') {
          field += '"'
          index += 2
          continue
        }
        inQuotes = false
        index += 1
        continue
      }
      field += char
      index += 1
      continue
    }
    if (char === '"' && field === '') {
      inQuotes = true
      index += 1
      continue
    }
    if (char === delimiter) {
      row.push(field)
      field = ''
      index += 1
      continue
    }
    if (char === '\r') {
      index += 1
      continue
    }
    if (char === '\n') {
      row.push(field)
      records.push(row)
      row = []
      field = ''
      index += 1
      continue
    }
    field += char
    index += 1
  }
  if (inQuotes) throw new Error('引号没有闭合，请检查 CSV 里的双引号')
  row.push(field)
  records.push(row)

  const filtered = records.filter((record) => record.some((cell) => cell.trim() !== ''))
  if (!filtered.length) throw new Error('没有解析到任何数据行')
  const headers = filtered[0].map((cell) => cell.trim())
  const rows = filtered.slice(1)
  if (!rows.length) warnings.push('只有表头，没有数据行')
  if (new Set(headers).size !== headers.length) warnings.push('存在重复表头，重复列会被后出现的值覆盖')
  if (rows.some((record) => record.length !== headers.length)) {
    warnings.push('部分行的列数与表头不一致，缺失列按空值处理')
  }
  return { headers, rows, delimiter, warnings }
}

type Token = { type: 'key'; key: string } | { type: 'index'; index: number }

const parsePath = (header: string): Token[] => {
  const tokens: Token[] = []
  let buffer = ''
  let index = 0
  const flushKey = () => {
    const key = buffer.trim()
    if (key) tokens.push({ type: 'key', key })
    buffer = ''
  }
  while (index < header.length) {
    const char = header[index]
    if (char === '.') {
      flushKey()
      index += 1
      continue
    }
    if (char === '[') {
      flushKey()
      const end = header.indexOf(']', index)
      if (end === -1) throw new Error(`表头「${header}」的方括号没有闭合`)
      const inner = header.slice(index + 1, end).trim()
      if (!inner) throw new Error(`表头「${header}」里有空的方括号，请写成 [0] 或 [key]`)
      if (/^\d+$/.test(inner)) tokens.push({ type: 'index', index: Number(inner) })
      else tokens.push({ type: 'key', key: inner })
      index = end + 1
      continue
    }
    buffer += char
    index += 1
  }
  flushKey()
  return tokens
}

const coerceValue = (raw: string, enabled: boolean): unknown => {
  const text = raw.trim()
  if (!enabled) return text
  if (text === '') return null
  if (text.toLowerCase() === 'true') return true
  if (text.toLowerCase() === 'false') return false
  if (text.toLowerCase() === 'null') return null
  if (/^-?(0|[1-9]\d{0,14})$/.test(text)) return Number(text)
  if (/^-?(0|[1-9]\d*)\.\d+$/.test(text)) return Number(text)
  return text
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

interface SetContext {
  conflicts: number
  warnings: string[]
}

const setPath = (root: Record<string, unknown>, tokens: Token[], value: unknown, context: SetContext, header: string) => {
  let cursor: Record<string, unknown> | unknown[] = root
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]
    const last = i === tokens.length - 1

    if (token.type === 'key') {
      if (Array.isArray(cursor)) {
        context.conflicts += 1
        context.warnings.push(`表头「${header}」与前面的数组结构冲突，已跳过`)
        return
      }
      if (last) {
        const existing = cursor[token.key]
        if (existing !== undefined && existing !== null && !isPlainObject(existing)) {
          context.conflicts += 1
          cursor[token.key] = Array.isArray(existing) ? [...existing, value] : [existing, value]
          return
        }
        if (Array.isArray(existing)) {
          context.conflicts += 1
          cursor[token.key] = [...existing, value]
          return
        }
        cursor[token.key] = value
        return
      }
      let next = cursor[token.key]
      if (next === undefined || next === null) {
        next = tokens[i + 1].type === 'index' ? [] : {}
        cursor[token.key] = next
      }
      if (!isPlainObject(next) && !Array.isArray(next)) {
        context.conflicts += 1
        const wrapped = [next]
        cursor[token.key] = wrapped
        next = wrapped
      }
      cursor = next as Record<string, unknown> | unknown[]
      continue
    }

    // 数组下标
    if (!Array.isArray(cursor)) {
      context.conflicts += 1
      context.warnings.push(`表头「${header}」里出现方括号下标，但上层结构不是数组，已跳过`)
      return
    }
    const position = token.index
    if (position > 10_000) throw new Error(`表头「${header}」的数组下标过大（${position}）`)
    if (last) {
      cursor[position] = value
      return
    }
    let next = cursor[position]
    if (next === undefined || next === null) {
      next = tokens[i + 1].type === 'index' ? [] : {}
      cursor[position] = next
    }
    cursor = next as Record<string, unknown> | unknown[]
  }
}

const measureDepth = (value: unknown, depth = 1): number => {
  if (Array.isArray(value)) {
    return value.reduce<number>((max, item) => Math.max(max, measureDepth(item, depth + 1)), depth)
  }
  if (isPlainObject(value)) {
    const entries = Object.values(value)
    return entries.reduce<number>((max, item) => Math.max(max, measureDepth(item, depth + 1)), depth)
  }
  return depth
}

export function buildNested(table: CsvTable, options: NestedOptions): NestedResult {
  const warnings = [...table.warnings]
  const typedPaths = table.headers.map((header) => {
    if (!header) {
      warnings.push('存在空表头，该列被忽略')
      return null
    }
    return parsePath(header)
  })

  const context: SetContext = { conflicts: 0, warnings }
  let value: unknown

  if (options.mode === 'group') {
    const keyIndex = options.keyColumn ? table.headers.indexOf(options.keyColumn) : -1
    const groupIndex = options.groupColumn ? table.headers.indexOf(options.groupColumn) : -1
    if (options.keyColumn && keyIndex === -1) throw new Error(`找不到键列「${options.keyColumn}」，请先确认表头`)
    if (!options.keyColumn && groupIndex === -1) throw new Error(`找不到分组列「${options.groupColumn ?? ''}」，请先确认表头`)
    const grouped: Record<string, unknown> = Object.create(null)
    const rowsByGroup = new Map<string, unknown[]>()

    table.rows.forEach((row) => {
      const record = buildRecord(table.headers, typedPaths, row, options, context)
      if (keyIndex !== -1) {
        const key = (row[keyIndex] ?? '').trim() || '(空)'
        grouped[key] = record
      } else {
        const key = (row[groupIndex] ?? '').trim() || '(空)'
        const bucket = rowsByGroup.get(key) ?? []
        bucket.push(record)
        rowsByGroup.set(key, bucket)
      }
    })

    value = keyIndex !== -1 ? grouped : Object.fromEntries(rowsByGroup)
  } else {
    value = table.rows.map((row) => buildRecord(table.headers, typedPaths, row, options, context))
  }

  return {
    value,
    warnings: [...new Set(warnings)],
    stats: {
      rows: table.rows.length,
      columns: table.headers.length,
      depth: measureDepth(value),
      conflicts: context.conflicts,
    },
  }
}

function buildRecord(
  headers: string[],
  typedPaths: Array<Token[] | null>,
  row: string[],
  options: NestedOptions,
  context: SetContext,
) {
  const record: Record<string, unknown> = Object.create(null)
  headers.forEach((header, columnIndex) => {
    const tokens = typedPaths[columnIndex]
    if (!tokens || !tokens.length) return
    const raw = row[columnIndex] ?? ''
    setPath(record, tokens, coerceValue(raw, options.coerce), context, header)
  })
  return { ...record }
}
