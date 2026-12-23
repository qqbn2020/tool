/**
 * SQL SELECT → Laravel Query Builder / Eloquent / Knex 查询构造器
 * 只处理单表 / JOIN / WHERE / GROUP / HAVING / ORDER / LIMIT 这类常规 SELECT；
 * 遇到窗口函数、CTE、子查询等复杂结构会明确提示「转成 whereRaw / raw」而不是硬编造。
 */

export type QueryTarget = 'laravel' | 'eloquent' | 'knex'

export interface ParseResult {
  distinct: boolean
  columns: Array<{ expr: string; alias?: string }>
  table: string
  tableAlias?: string
  joins: Array<{ type: 'inner' | 'left' | 'right' | 'cross'; table: string; alias?: string; on?: string }>
  where?: string
  groupBy: string[]
  having?: string
  orderBy: Array<{ expr: string; dir: 'asc' | 'desc' }>
  limit?: number
  offset?: number
}

const pushWarning = (warnings: string[], text: string) => {
  if (!warnings.includes(text)) warnings.push(text)
}

/** 按顶层关键字切分（忽略括号与引号里的内容） */
const splitTopLevel = (sql: string, separator: RegExp): string[] => {
  const parts: string[] = []
  let depth = 0
  let quote: string | null = null
  let buffer = ''
  for (let index = 0; index < sql.length; index += 1) {
    const char = sql[index]
    if (quote) {
      buffer += char
      if (char === quote && sql[index - 1] !== '\\') quote = null
      continue
    }
    if (char === "'" || char === '"' || char === '`') {
      quote = char
      buffer += char
      continue
    }
    if (char === '(') depth += 1
    if (char === ')') depth -= 1
    if (depth === 0 && char === ',') {
      parts.push(buffer.trim())
      buffer = ''
      continue
    }
    buffer += char
  }
  if (buffer.trim()) parts.push(buffer.trim())
  return parts.filter(Boolean)
}

const findTopLevelKeyword = (sql: string, keyword: string): number => {
  const lower = sql.toLowerCase()
  let depth = 0
  let quote: string | null = null
  for (let index = 0; index < lower.length; index += 1) {
    const char = sql[index]
    if (quote) {
      if (char === quote && sql[index - 1] !== '\\') quote = null
      continue
    }
    if (char === "'" || char === '"' || char === '`') {
      quote = char
      continue
    }
    if (char === '(') depth += 1
    if (char === ')') depth -= 1
    if (depth !== 0) continue
    if (lower.startsWith(keyword, index)) {
      const before = index === 0 ? ' ' : lower[index - 1]
      const after = lower[index + keyword.length] ?? ' '
      if (/[\s)]/.test(before) && /[\s(]/.test(after)) return index
    }
  }
  return -1
}

const parseTableRef = (text: string): { table: string; alias?: string } => {
  const trimmed = text.trim().replace(/\s+/g, ' ')
  const match = trimmed.match(/^([`"\w.]+)(?:\s+(?:as\s+)?([`"\w]+))?$/i)
  if (!match) throw new Error(`无法解析表名：${text}`)
  const table = match[1].replace(/[`"]/g, '')
  const alias = match[2] ? match[2].replace(/[`"]/g, '') : undefined
  return { table, alias }
}

const stripSqlComments = (sql: string): string => sql.replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ')

export function parseSelect(input: string): { query: ParseResult; warnings: string[] } {
  const warnings: string[] = []
  const sql = stripSqlComments(input).trim().replace(/;+\s*$/, '')
  if (!sql) throw new Error('请先粘贴 SQL')
  const lower = sql.toLowerCase()
  if (!/^\s*select\b/.test(lower)) throw new Error('目前只支持 SELECT 查询（含 JOIN / 聚合 / 排序）')
  if (/\bwith\b/i.test(sql.slice(0, 40))) throw new Error('CTE（WITH ...）暂不支持，请先把子查询展开')
  if (/\bunion\b/i.test(sql)) throw new Error('UNION 暂不支持，请拆成两条 SQL 分别转换')

  const fromIndex = findTopLevelKeyword(sql, 'from')
  if (fromIndex === -1) throw new Error('SQL 里找不到 FROM 子句')

  const selectPart = sql.slice(0, fromIndex).replace(/^\s*select\s+/i, '').trim()
  const rest = sql.slice(fromIndex + 4)

  // 切出 WHERE / GROUP BY / HAVING / ORDER BY / LIMIT / OFFSET
  const clauses: Array<{ key: string; index: number }> = []
  ;['where', 'group by', 'having', 'order by', 'limit', 'offset'].forEach((key) => {
    const index = findTopLevelKeyword(rest, key)
    if (index !== -1) clauses.push({ key, index })
  })
  clauses.sort((a, b) => a.index - b.index)

  const fromSection = clauses.length ? rest.slice(0, clauses[0].index) : rest
  const clauseText = new Map<string, string>()
  clauses.forEach((clause, i) => {
    const end = i + 1 < clauses.length ? clauses[i + 1].index : rest.length
    clauseText.set(clause.key, rest.slice(clause.index + clause.key.length, end).trim())
  })

  // FROM 段里可能有 JOIN
  const joinRegex = /\b(inner\s+join|left\s+outer\s+join|left\s+join|right\s+join|cross\s+join|join)\b/i
  const firstJoin = fromSection.search(joinRegex)
  const tableSection = firstJoin === -1 ? fromSection : fromSection.slice(0, firstJoin)
  const joinSection = firstJoin === -1 ? '' : fromSection.slice(firstJoin)

  if (/\(\s*select/i.test(tableSection)) throw new Error('FROM 里是子查询，请先把它改写成视图或临时表')
  const tableRef = parseTableRef(tableSection)

  const joins: ParseResult['joins'] = []
  if (joinSection) {
    const joinParts = joinSection.split(/\b((?:inner\s+|left\s+(?:outer\s+)?|right\s+|cross\s+)?join)\b/i)
    for (let index = 1; index < joinParts.length; index += 2) {
      const kindText = joinParts[index].toLowerCase().replace(/\s+/g, ' ').trim()
      const body = (joinParts[index + 1] ?? '').trim()
      const type: 'inner' | 'left' | 'right' | 'cross' = kindText.startsWith('left') ? 'left' : kindText.startsWith('right') ? 'right' : kindText.startsWith('cross') ? 'cross' : 'inner'
      const onIndex = body.search(/\bon\b/i)
      const target = onIndex === -1 ? body : body.slice(0, onIndex)
      const on = onIndex === -1 ? undefined : body.slice(onIndex + 2).trim()
      const ref = parseTableRef(target)
      if (type === 'cross') pushWarning(warnings, 'CROSS JOIN 在 Laravel 里没有直接对应方法，已按 join 输出，请自行确认')
      joins.push({ type, table: ref.table, alias: ref.alias, on })
      if (on && /\bor\b/i.test(on)) pushWarning(warnings, `JOIN 的 ON 条件里有 OR，已原样输出，请人工检查`)
    }
  }

  const distinct = /^distinct\b/i.test(selectPart)
  const columnText = selectPart.replace(/^distinct\s+/i, '')
  const columns = splitTopLevel(columnText, /,/).map((item) => {
    const aliasMatch = item.match(/^(.*?)\s+as\s+([`"\w]+)$/i)
    if (aliasMatch) return { expr: aliasMatch[1].trim(), alias: aliasMatch[2].replace(/[`"]/g, '') }
    const implicit = item.match(/^([`"\w.]+)\s+([A-Za-z_]\w*)$/)
    if (implicit && !/^(asc|desc)$/i.test(implicit[2])) return { expr: implicit[1], alias: implicit[2] }
    return { expr: item }
  })

  const limitText = clauseText.get('limit')
  const offsetText = clauseText.get('offset')
  let limit: number | undefined
  let offset: number | undefined
  if (limitText) {
    if (/^\d+$/.test(limitText)) limit = Number(limitText)
    else if (/^\d+\s*,\s*\d+$/.test(limitText)) {
      const [start, count] = limitText.split(',').map((item) => Number(item.trim()))
      offset = start
      limit = count
    } else pushWarning(warnings, `LIMIT 「${limitText}」不是纯数字，已忽略`)
  }
  if (offsetText) {
    if (/^\d+$/.test(offsetText)) offset = Number(offsetText)
    else pushWarning(warnings, `OFFSET「${offsetText}」不是纯数字，已忽略`)
  }

  const orderText = clauseText.get('order by')
  const orderBy = orderText
    ? splitTopLevel(orderText, /,/).map((item) => {
        const match = item.match(/^(.*?)(?:\s+(asc|desc))?$/i)
        return { expr: (match?.[1] ?? item).trim(), dir: (match?.[2]?.toLowerCase() === 'desc' ? 'desc' : 'asc') as 'asc' | 'desc' }
      })
    : []

  const groupText = clauseText.get('group by')
  const groupBy = groupText ? splitTopLevel(groupText, /,/).map((item) => item.trim()) : []

  const query: ParseResult = {
    distinct,
    columns,
    table: tableRef.table,
    tableAlias: tableRef.alias,
    joins,
    where: clauseText.get('where'),
    groupBy,
    having: clauseText.get('having'),
    orderBy,
    limit,
    offset,
  }

  if (/over\s*\(/i.test(sql)) pushWarning(warnings, 'SQL 里有窗口函数（OVER），转换结果会把它当成原始表达式，请人工调整')
  if (clauseText.get('where') && /\(\s*select/i.test(clauseText.get('where') ?? '')) pushWarning(warnings, 'WHERE 里有子查询，相关条件会退化为 whereRaw')

  return { query, warnings }
}

/** WHERE 条件 → 结构化条件树 */
type CondNode =
  | { type: 'and' | 'or'; left: CondNode; right: CondNode }
  | { type: 'group'; node: CondNode }
  | { type: 'raw'; text: string }
  | { type: 'compare'; column: string; op: string; value: string }
  | { type: 'in'; column: string; values: string[]; not: boolean }
  | { type: 'between'; column: string; from: string; to: string; not: boolean }
  | { type: 'null'; column: string; not: boolean }
  | { type: 'like'; column: string; value: string; not: boolean }
  | { type: 'columnCompare'; left: string; op: string; right: string }

const splitBoolean = (text: string, keyword: 'and' | 'or'): string[] => {
  const parts: string[] = []
  const lower = text.toLowerCase()
  let depth = 0
  let quote: string | null = null
  let buffer = ''
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    if (quote) {
      buffer += char
      if (char === quote) quote = null
      continue
    }
    if (char === "'" || char === '"') {
      quote = char
      buffer += char
      continue
    }
    if (char === '(') depth += 1
    if (char === ')') depth -= 1
    if (depth === 0 && lower.startsWith(keyword, index) && /\s/.test(lower[index - 1] ?? ' ') && /\s/.test(lower[index + keyword.length] ?? ' ')) {
      parts.push(buffer.trim())
      buffer = ''
      index += keyword.length - 1
      continue
    }
    buffer += char
  }
  if (buffer.trim()) parts.push(buffer.trim())
  return parts
}

const parseCondition = (text: string): CondNode => {
  const trimmed = text.trim()
  if (!trimmed) return { type: 'raw', text: '' }
  if (trimmed.startsWith('(') && trimmed.endsWith(')')) return { type: 'group', node: parseCondition(trimmed.slice(1, -1)) }

  const orParts = splitBoolean(trimmed, 'or')
  if (orParts.length > 1) return orParts.map(parseCondition).reduce((left, right) => ({ type: 'or', left, right }))

  // BETWEEN 里的 AND 不能被当成连接词：把「x BETWEEN 1」和后面的「2」重新拼回去
  const andParts = splitBoolean(trimmed, 'and')
  const mergedParts: string[] = []
  andParts.forEach((part) => {
    const previous = mergedParts[mergedParts.length - 1]
    if (previous !== undefined && /\bbetween\s+\S+$/i.test(previous)) {
      mergedParts[mergedParts.length - 1] = `${previous} AND ${part}`
      return
    }
    mergedParts.push(part)
  })
  if (mergedParts.length > 1) return mergedParts.map(parseCondition).reduce((left, right) => ({ type: 'and', left, right }))

  const nullMatch = trimmed.match(/^(.+?)\s+is\s+(not\s+)?null$/i)
  if (nullMatch) return { type: 'null', column: nullMatch[1].trim(), not: Boolean(nullMatch[2]) }

  const betweenMatch = trimmed.match(/^(.+?)\s+(not\s+)?between\s+(.+?)\s+and\s+(.+)$/i)
  if (betweenMatch) return { type: 'between', column: betweenMatch[1].trim(), not: Boolean(betweenMatch[2]), from: betweenMatch[3].trim(), to: betweenMatch[4].trim() }

  const inMatch = trimmed.match(/^(.+?)\s+(not\s+)?in\s*\((.*)\)$/i)
  if (inMatch) {
    return { type: 'in', column: inMatch[1].trim(), not: Boolean(inMatch[2]), values: splitTopLevel(inMatch[3], /,/).map((item) => item.trim()) }
  }

  const likeMatch = trimmed.match(/^(.+?)\s+(not\s+)?(like|ilike)\s+(.+)$/i)
  if (likeMatch) return { type: 'like', column: likeMatch[1].trim(), not: Boolean(likeMatch[2]), value: likeMatch[4].trim() }

  const compareMatch = trimmed.match(/^(.+?)\s*(>=|<=|<>|!=|=|>|<)\s*(.+)$/)
  if (compareMatch) {
    const column = compareMatch[1].trim()
    const op = compareMatch[2]
    const value = compareMatch[3].trim()
    // 函数调用、占位符这类没法用 where('col', op, value) 表达，交给 whereRaw
    if (/\(/.test(column) || /\(/.test(value) || value === '?') return { type: 'raw', text: trimmed }
    const isColumn = /^[A-Za-z_]\w*(\.[A-Za-z_]\w*)?$/.test(value) && !/^(null|true|false)$/i.test(value)
    if (isColumn) return { type: 'columnCompare', left: column, op, right: value }
    return { type: 'compare', column, op, value }
  }
  return { type: 'raw', text: trimmed }
}

const isNumberLiteral = (value: string) => /^-?\d+(\.\d+)?$/.test(value)
const isQuoted = (value: string) => (value.startsWith("'") && value.endsWith("'")) || (value.startsWith('"') && value.endsWith('"'))
const unquote = (value: string) => (isQuoted(value) ? value.slice(1, -1).replace(/''/g, "'") : value)
const unbacktick = (value: string) => value.replace(/[`"]/g, '').trim()
const escapePhp = (value: string) => value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")

const valueToPhp = (value: string): string => {
  const raw = value.trim()
  if (/^null$/i.test(raw)) return 'null'
  if (/^true$/i.test(raw)) return 'true'
  if (/^false$/i.test(raw)) return 'false'
  if (isNumberLiteral(raw)) return raw
  if (isQuoted(raw)) return `'${escapePhp(unquote(raw))}'`
  return `'${escapePhp(raw)}'`
}

const valueToJs = (value: string): string => {
  const raw = value.trim()
  if (/^null$/i.test(raw)) return 'null'
  if (/^true$/i.test(raw)) return 'true'
  if (/^false$/i.test(raw)) return 'false'
  if (isNumberLiteral(raw)) return raw
  if (isQuoted(raw)) return `'${unquote(raw).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
  return `'${raw}'`
}

interface EmitContext {
  target: QueryTarget
  warnings: string[]
}

const laravelLine = (level: number, receiver: 'chain' | '$q', call: string): string => `${'  '.repeat(level)}${receiver === 'chain' ? '->' : '$q->'}${call}`

const emitCondition = (node: CondNode, ctx: EmitContext, chain: 'where' | 'orWhere', level: number, receiver: 'chain' | '$q' = 'chain'): string[] => {
  const call = (name: string) => `${chain === 'orWhere' ? `or${name[0].toUpperCase()}${name.slice(1)}` : name}`
  switch (node.type) {
    case 'and':
      return [...emitCondition(node.left, ctx, chain, level, receiver), ...emitCondition(node.right, ctx, 'where', level, receiver)]
    case 'or':
      return [...emitCondition(node.left, ctx, chain, level, receiver), ...emitCondition(node.right, ctx, 'orWhere', level, receiver)]
    case 'group': {
      const inner = emitCondition(node.node, ctx, 'where', level + 1, '$q')
      return [
        laravelLine(level, receiver, `${call('where')}(function ($q) {`),
        ...inner,
        `${'  '.repeat(level)}})`,
      ]
    }
    case 'null':
      return [laravelLine(level, receiver, `${call(node.not ? 'whereNotNull' : 'whereNull')}('${unbacktick(node.column)}')`)]
    case 'in':
      return [laravelLine(level, receiver, `${call(node.not ? 'whereNotIn' : 'whereIn')}('${unbacktick(node.column)}', [${node.values.map((value) => valueToPhp(value)).join(', ')}])`)]
    case 'between':
      return [laravelLine(level, receiver, `${call(node.not ? 'whereNotBetween' : 'whereBetween')}('${unbacktick(node.column)}', [${valueToPhp(node.from)}, ${valueToPhp(node.to)}])`)]
    case 'like': {
      const value = isQuoted(node.value) ? unquote(node.value) : node.value
      return [laravelLine(level, receiver, `${call('where')}('${unbacktick(node.column)}', '${node.not ? 'not like' : 'like'}', '${escapePhp(value)}')`)]
    }
    case 'compare':
      return [laravelLine(level, receiver, `${call('where')}('${unbacktick(node.column)}', '${node.op}', ${valueToPhp(node.value)})`)]
    case 'columnCompare':
      return [laravelLine(level, receiver, `${call('whereColumn')}('${unbacktick(node.left)}', '${node.op}', '${unbacktick(node.right)}')`)]
    default:
      pushWarning(ctx.warnings, `条件「${node.text}」结构无法安全改写，已退化为 whereRaw`)
      return [laravelLine(level, receiver, `${call('whereRaw')}('${escapePhp(node.text)}')`)]
  }
}

const knexLine = (level: number, receiver: 'chain' | 'this', call: string): string => `${'  '.repeat(level)}${receiver === 'chain' ? '.' : 'this.'}${call}`

const emitKnexCondition = (node: CondNode, ctx: EmitContext, chain: 'where' | 'orWhere', level: number, receiver: 'chain' | 'this' = 'chain'): string[] => {
  const call = (name: string) => (chain === 'orWhere' ? `or${name[0].toUpperCase()}${name.slice(1)}` : name)
  switch (node.type) {
    case 'and':
      return [...emitKnexCondition(node.left, ctx, chain, level, receiver), ...emitKnexCondition(node.right, ctx, 'where', level, receiver)]
    case 'or':
      return [...emitKnexCondition(node.left, ctx, chain, level, receiver), ...emitKnexCondition(node.right, ctx, 'orWhere', level, receiver)]
    case 'group': {
      const inner = emitKnexCondition(node.node, ctx, 'where', level + 1, 'this')
      return [knexLine(level, receiver, `${call('where')}(function () {`), ...inner, `${'  '.repeat(level)}})`]
    }
    case 'null':
      return [knexLine(level, receiver, `${call(node.not ? 'whereNotNull' : 'whereNull')}('${unbacktick(node.column)}')`)]
    case 'in':
      return [knexLine(level, receiver, `${call(node.not ? 'whereNotIn' : 'whereIn')}('${unbacktick(node.column)}', [${node.values.map((value) => valueToJs(value)).join(', ')}])`)]
    case 'between':
      return [knexLine(level, receiver, `${call(node.not ? 'whereNotBetween' : 'whereBetween')}('${unbacktick(node.column)}', [${valueToJs(node.from)}, ${valueToJs(node.to)}])`)]
    case 'like': {
      const value = isQuoted(node.value) ? unquote(node.value) : node.value
      return [knexLine(level, receiver, `${call('where')}('${unbacktick(node.column)}', '${node.not ? 'not like' : 'like'}', '${value.replace(/'/g, "\\'")}')`)]
    }
    case 'compare':
      return [knexLine(level, receiver, `${call('where')}('${unbacktick(node.column)}', '${node.op}', ${valueToJs(node.value)})`)]
    case 'columnCompare':
      return [knexLine(level, receiver, `${call('whereColumn')}('${unbacktick(node.left)}', '${node.op}', '${unbacktick(node.right)}')`)]
    default:
      pushWarning(ctx.warnings, `条件「${node.text}」结构无法安全改写，已退化为 whereRaw`)
      return [knexLine(level, receiver, `${call('whereRaw')}(${JSON.stringify(node.text)})`)]
  }
}

const modelName = (table: string): string => {
  const studly = table
    .split(/[_\-\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
  if (studly.endsWith('ies')) return `${studly.slice(0, -3)}y`
  if (studly.endsWith('ses')) return studly.slice(0, -2)
  if (studly.endsWith('s') && !studly.endsWith('ss')) return studly.slice(0, -1)
  return studly || 'Model'
}

const isSimpleColumn = (expr: string) => /^[`"]?[A-Za-z_]\w*[`"]?(\.[`"]?[A-Za-z_]\w*[`"]?)*$/.test(expr.trim()) || expr.trim() === '*'

export function sqlToQuery(input: string, target: QueryTarget): { code: string; warnings: string[]; table: string } {
  const { query, warnings } = parseSelect(input)
  const ctx: EmitContext = { target, warnings }
  const lines: string[] = []

  const tableExpr = query.tableAlias ? `${query.table} as ${query.tableAlias}` : query.table
  const head = target === 'laravel' ? `DB::table('${tableExpr}')` : target === 'eloquent' ? `${modelName(query.table)}::query()` : `knex('${tableExpr}')`
  lines.push(head)

  // select
  const columnArgs = query.columns.map((column) => {
    const expr = column.expr.trim()
    const alias = column.alias ? ` as ${column.alias}` : ''
    if (target === 'knex') {
      return isSimpleColumn(expr) ? `'${unbacktick(expr)}${alias}'` : `knex.raw('${escapePhp(expr + alias)}')`
    }
    return isSimpleColumn(expr) ? `'${unbacktick(expr)}${alias}'` : `DB::raw('${escapePhp(expr + alias)}')`
  })
  if (!(query.columns.length === 1 && query.columns[0].expr.trim() === '*' && !query.columns[0].alias)) {
    const dot = target === 'knex' ? '.' : '->'
    if (columnArgs.length === 1) lines.push(`  ${dot}select(${columnArgs[0]})`)
    else lines.push(`  ${dot}select([\n${columnArgs.map((arg) => `    ${arg},`).join('\n')}\n  ])`)
  }
  if (query.distinct) lines.push(`  ${target === 'knex' ? '.' : '->'}distinct()`)

  // joins
  query.joins.forEach((join) => {
    const target_ = join.alias ? `${join.table} as ${join.alias}` : join.table
    if (!join.on) {
      pushWarning(warnings, `JOIN ${join.table} 没有 ON 条件，已按 cross join 处理`)
      lines.push(`  ${target === 'knex' ? '.' : '->'}crossJoin('${target_}')`)
      return
    }
    const onMatch = join.on.match(/^(.+?)\s*(=|>=|<=|<>|!=|>|<)\s*(.+)$/)
    const method = join.type === 'left' ? 'leftJoin' : join.type === 'right' ? 'rightJoin' : 'join'
    const isColumnRef = (value: string) => /^[A-Za-z_]\w*(\.[A-Za-z_]\w*)?$/.test(value) && !/^(null|true|false)$/i.test(value)
    if (onMatch && !/\band\b|\bor\b/i.test(join.on) && isColumnRef(unbacktick(onMatch[3]))) {
      const left = unbacktick(onMatch[1])
      const right = unbacktick(onMatch[3])
      if (target === 'knex') lines.push(`  .${method}('${target_}', '${left}', '${right}')`)
      else lines.push(`  ->${method}('${target_}', '${left}', '${onMatch[2]}', '${right}')`)
      return
    }
    // 复合 ON（列与列比较 + 字面量条件）：用 closure
    const parts = splitBoolean(join.on, 'and')
    if (target === 'knex') {
      lines.push(`  .${method}('${target_}', function () {`)
      parts.forEach((part) => {
        const match = part.match(/^(.+?)\s*(=|>=|<=|<>|!=|>|<)\s*(.+)$/)
        if (match && isColumnRef(unbacktick(match[3]))) lines.push(`    this.on('${unbacktick(match[1])}', '${match[2]}', '${unbacktick(match[3])}')`)
        else if (match) lines.push(`    this.where('${unbacktick(match[1])}', '${match[2]}', ${valueToJs(match[3])})`)
        else lines.push(`    this.whereRaw(${JSON.stringify(part)})`)
      })
      lines.push('  })')
    } else {
      lines.push(`  ->${method}('${target_}', function ($join) {`)
      parts.forEach((part) => {
        const match = part.match(/^(.+?)\s*(=|>=|<=|<>|!=|>|<)\s*(.+)$/)
        if (match && isColumnRef(unbacktick(match[3]))) lines.push(`    $join->on('${unbacktick(match[1])}', '${match[2]}', '${unbacktick(match[3])}')`)
        else if (match) lines.push(`    $join->where('${unbacktick(match[1])}', '${match[2]}', ${valueToPhp(match[3])})`)
        else lines.push(`    $join->whereRaw('${escapePhp(part)}')`)
      })
      lines.push('  })')
    }
  })

  // where
  if (query.where) {
    const node = parseCondition(query.where)
    lines.push(...(target === 'knex' ? emitKnexCondition(node, ctx, 'where', 1) : emitCondition(node, ctx, 'where', 1)))
  }

  // group / having / order / limit / offset
  if (query.groupBy.length) {
    lines.push(`  ${target === 'knex' ? '.' : '->'}groupBy(${query.groupBy.map((item) => `'${unbacktick(item)}'`).join(', ')})`)
  }
  if (query.having) {
    if (target === 'knex') lines.push(`  .havingRaw(${JSON.stringify(query.having)})`)
    else lines.push(`  ->havingRaw('${escapePhp(query.having)}')`)
  }
  query.orderBy.forEach((order) => {
    const expr = unbacktick(order.expr)
    if (target === 'knex') lines.push(`  .orderBy('${expr}', '${order.dir}')`)
    else lines.push(`  ->orderBy('${expr}', '${order.dir}')`)
  })
  if (typeof query.limit === 'number') lines.push(`  ${target === 'knex' ? '.' : '->'}limit(${query.limit})`)
  if (typeof query.offset === 'number') lines.push(`  ${target === 'knex' ? '.' : '->'}offset(${query.offset})`)

  if (target === 'knex') {
    lines.push('  ;')
  } else {
    lines.push('  ->get();')
  }

  const header = [
    `// 由 SQL 转换：${query.table}${query.tableAlias ? ` as ${query.tableAlias}` : ''}`,
    `// 目标：${target === 'laravel' ? 'Laravel Query Builder' : target === 'eloquent' ? `Eloquent（模型 ${modelName(query.table)}）` : 'Knex'}`,
  ].join('\n')

  return { code: `${header}\n${lines.join('\n')}\n`, warnings: [...new Set(warnings)], table: query.table }
}



