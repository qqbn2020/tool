/**
 * SQL 执行计划解读（纯文本规则，不连接数据库）：
 * 能识别 MySQL 表格输出 / MySQL EXPLAIN FORMAT=JSON / PostgreSQL 文本树 / SQLite EXPLAIN QUERY PLAN，
 * 输出结构化步骤、风险清单与评分，并对每条结论说明依据。
 */

export interface ExplainStep {
  depth: number
  label: string
  detail: string
  kind: string
}

export interface ExplainFinding {
  level: 'high' | 'warn' | 'info' | 'ok'
  title: string
  detail: string
}

export interface ExplainResult {
  format: string
  steps: ExplainStep[]
  findings: ExplainFinding[]
  score: number
  summary: string
  columns: string[]
  rows: string[][]
  notes: string[]
}

const LEVEL_PENALTY: Record<ExplainFinding['level'], number> = { high: 22, warn: 8, info: 1, ok: 0 }

const finish = (
  format: string,
  steps: ExplainStep[],
  findings: ExplainFinding[],
  extra: { columns?: string[]; rows?: string[][]; notes?: string[] } = {},
): ExplainResult => {
  const penalty = findings.reduce((sum, item) => sum + LEVEL_PENALTY[item.level], 0)
  const score = Math.max(0, Math.min(100, 100 - penalty))
  const highCount = findings.filter((item) => item.level === 'high').length
  const warnCount = findings.filter((item) => item.level === 'warn').length
  const summary =
    highCount || warnCount
      ? `${format}：发现 ${highCount} 个高风险、${warnCount} 个需要关注的点，评分 ${score}/100。`
      : `${format}：没有发现明显的性能风险，评分 ${score}/100。`
  return {
    format,
    steps,
    findings,
    score,
    summary,
    columns: extra.columns ?? [],
    rows: extra.rows ?? [],
    notes: extra.notes ?? [],
  }
}

/** ---------- MySQL EXPLAIN FORMAT=JSON ---------- */

const walkMysqlJson = (node: Record<string, unknown>, depth: number, steps: ExplainStep[], findings: ExplainFinding[]) => {
  if (!node || typeof node !== 'object') return

  const table = node.table as Record<string, unknown> | undefined
  if (table && typeof table === 'object') {
    const name = String(table.table_name ?? '?')
    const access = String(table.access_type ?? '')
    const key = table.key === null || table.key === undefined ? '' : String(table.key)
    const possible = table.possible_keys ? (Array.isArray(table.possible_keys) ? table.possible_keys.join('/') : String(table.possible_keys)) : ''
    const scanned = Number((table.rows_examined_per_scan as number) ?? 0)
    const produced = Number((table.rows_produced_per_join as number) ?? 0)
    const filtered = Number((table.filtered as number) ?? 100)
    const costInfo = (table.cost_info as Record<string, unknown> | undefined) ?? {}
    const readCost = costInfo.read_cost ?? costInfo.prefix_cost ?? ''
    const detailParts = [
      access ? `访问方式 ${access}` : '',
      key ? `使用索引 ${key}` : '未使用索引',
      scanned ? `扫描 ${scanned} 行` : '',
      produced ? `产出 ${produced} 行` : '',
      filtered && filtered !== 100 ? `过滤后 ${filtered}%` : '',
      readCost !== '' ? `读取代价 ${readCost}` : '',
    ].filter(Boolean)
    steps.push({ depth, label: `表 ${name}`, detail: detailParts.join(' · '), kind: 'table' })

    if (access === 'ALL') {
      findings.push({
        level: scanned > 1000 ? 'high' : 'warn',
        title: `表 ${name} 做了全表扫描`,
        detail: `access_type=ALL，预估扫描 ${scanned} 行${possible ? `，文件里存在候选索引 ${possible} 但没有被选用` : '，建议为 WHERE / JOIN 条件补索引'}`,
      })
    } else if (access === 'index') {
      findings.push({
        level: 'warn',
        title: `表 ${name} 走了全索引扫描`,
        detail: `access_type=index，会按索引顺序读完整个索引（${scanned} 行），比全表扫描略好但仍然偏重`,
      })
    }
    if (!key && possible) {
      findings.push({
        level: 'warn',
        title: `表 ${name} 有候选索引却没用`,
        detail: `possible_keys=${possible}，实际 key 为空：常见原因是条件上做了函数运算、隐式类型转换、或者索引选择性太差`,
      })
    }
    if (scanned > 0 && produced > 0 && scanned / Math.max(1, produced) > 50) {
      findings.push({
        level: 'warn',
        title: `表 ${name} 扫描效率低`,
        detail: `扫描 ${scanned} 行只产出 ${produced} 行（约 ${Math.round(scanned / produced)}:1），考虑把过滤条件前移或换更精确的索引`,
      })
    }
    const attached = table.attached_condition ? String(table.attached_condition) : ''
    if (attached) steps.push({ depth: depth + 1, label: '附加条件', detail: attached, kind: 'detail' })
  }

  const nested = node.nested_loop as unknown
  if (Array.isArray(nested)) {
    steps.push({ depth, label: '嵌套循环连接', detail: `共 ${nested.length} 个表参与`, kind: 'join' })
    nested.forEach((item) => {
      if (item && typeof item === 'object') walkMysqlJson(item as Record<string, unknown>, depth + 1, steps, findings)
    })
  }

  const groups: Array<[string, string, string]> = [
    ['ordering_operation', '排序', 'order'],
    ['grouping_operation', '分组', 'group'],
    ['duplicates_removal', '去重', 'group'],
  ]
  groups.forEach(([key, label, kind]) => {
    const child = node[key] as Record<string, unknown> | undefined
    if (!child || typeof child !== 'object') return
    const bits: string[] = []
    if (child.using_filesort === true) {
      bits.push('使用 filesort')
      findings.push({ level: 'warn', title: `${label}使用 filesort`, detail: '排序无法走索引顺序，会在内存或磁盘上重新排序；试着让 ORDER BY / GROUP BY 的列和索引顺序一致' })
    }
    if (child.using_temporary_table === true) {
      bits.push('使用临时表')
      findings.push({ level: 'warn', title: `${label}使用临时表`, detail: 'GROUP BY / DISTINCT 生成了临时表，数据量大时容易落到磁盘；考虑覆盖索引或改写查询' })
    }
    steps.push({ depth, label, detail: bits.join(' · ') || '无额外开销', kind })
    walkMysqlJson(child, depth + 1, steps, findings)
  })

  const union = node.union_result as Record<string, unknown> | undefined
  if (union && typeof union === 'object') {
    steps.push({ depth, label: 'UNION 结果合并', detail: String(union.table_name ?? ''), kind: 'union' })
    const specs = union.query_specifications
    if (Array.isArray(specs)) specs.forEach((spec) => spec && typeof spec === 'object' && walkMysqlJson(spec as Record<string, unknown>, depth + 1, steps, findings))
  }

  const materialized = node.materialized_from_subquery as Record<string, unknown> | undefined
  if (materialized && typeof materialized === 'object') {
    steps.push({ depth, label: '物化子查询', detail: '子查询结果被物化成临时结果集', kind: 'subquery' })
    walkMysqlJson(materialized, depth + 1, steps, findings)
  }

  const queryBlock = node.query_block as Record<string, unknown> | undefined
  if (queryBlock && typeof queryBlock === 'object') {
    walkMysqlJson(queryBlock, depth, steps, findings)
  }

  ;['select_list_subqueries', 'attached_subqueries', 'optimized_away_subqueries', 'having_subqueries'].forEach((key) => {
    const list = node[key]
    if (Array.isArray(list)) {
      steps.push({ depth, label: '子查询', detail: `${list.length} 个 ${key}`, kind: 'subquery' })
      list.forEach((item) => item && typeof item === 'object' && walkMysqlJson(item as Record<string, unknown>, depth + 1, steps, findings))
    }
  })
}

/** ---------- MySQL EXPLAIN 表格 ---------- */

const splitTableRow = (line: string): string[] => {
  if (line.includes('\t')) return line.split('\t').map((cell) => cell.trim())
  if (line.includes('|')) {
    return line
      .replace(/^\s*\|/, '')
      .replace(/\|\s*$/, '')
      .split('|')
      .map((cell) => cell.trim())
  }
  return line.split(/\s{2,}/).map((cell) => cell.trim())
}

const analyzeMysqlTable = (lines: string[]): ExplainResult | null => {
  const headerIndex = lines.findIndex((line) => {
    const lower = line.toLowerCase()
    return lower.includes('select_type') || (lower.includes('table') && lower.includes('rows') && lower.includes('type'))
  })
  if (headerIndex === -1) return null

  const columns = splitTableRow(lines[headerIndex]).filter(Boolean)
  if (!columns.length) return null
  const rows: string[][] = []
  for (let i = headerIndex + 1; i < lines.length; i++) {
    const line = lines[i]
    if (!line.trim()) continue
    if (/^[-+|\s]+$/.test(line)) continue
    const cells = splitTableRow(line)
    if (cells.length < Math.min(3, columns.length)) continue
    while (cells.length < columns.length) cells.push('')
    rows.push(cells.slice(0, columns.length))
  }
  if (!rows.length) return null

  const indexOf = (name: string) => columns.findIndex((column) => column.toLowerCase() === name)
  const typeIndex = indexOf('type')
  const keyIndex = indexOf('key')
  const possibleIndex = indexOf('possible_keys')
  const rowsIndex = indexOf('rows')
  const extraIndex = indexOf('extra')
  const tableIndex = indexOf('table')
  const selectTypeIndex = indexOf('select_type')

  const steps: ExplainStep[] = []
  const findings: ExplainFinding[] = []

  rows.forEach((row) => {
    const table = tableIndex >= 0 ? row[tableIndex] : '?'
    const access = typeIndex >= 0 ? row[typeIndex] : ''
    const key = keyIndex >= 0 ? row[keyIndex] : ''
    const possible = possibleIndex >= 0 ? row[possibleIndex] : ''
    const scanned = rowsIndex >= 0 ? Number(row[rowsIndex]) : 0
    const extra = extraIndex >= 0 ? row[extraIndex] : ''
    const selectType = selectTypeIndex >= 0 ? row[selectTypeIndex] : ''

    steps.push({
      depth: 0,
      label: `表 ${table}`,
      detail: [selectType && `查询类型 ${selectType}`, access && `访问方式 ${access}`, key ? `索引 ${key}` : '未用索引', scanned ? `扫描 ${scanned} 行` : '', extra].filter(Boolean).join(' · '),
      kind: 'table',
    })

    if (access === 'ALL') {
      findings.push({
        level: scanned > 1000 ? 'high' : 'warn',
        title: `表 ${table} 全表扫描`,
        detail: `type=ALL，预估扫描 ${scanned} 行${possible && possible !== 'NULL' ? `；有候选索引 ${possible} 但没被使用` : '；建议给 WHERE / JOIN 列建索引'}`,
      })
    } else if (access === 'index') {
      findings.push({ level: 'warn', title: `表 ${table} 全索引扫描`, detail: `type=index，按索引顺序遍历 ${scanned} 行，通常可加更精确的条件或覆盖索引改善` })
    } else if (!access || access === 'NULL') {
      findings.push({ level: 'info', title: `表 ${table} 没有访问方式信息`, detail: '可能是不需要读表的常量表（如 SELECT 1）或结果被优化器裁掉' })
    }
    if (!key && possible && possible !== 'NULL') {
      findings.push({ level: 'warn', title: `表 ${table} 有候选索引未使用`, detail: `possible_keys=${possible}，key 为空：常见于列上做函数运算、隐式类型转换、或者区分度太低` })
    }
    if (/Using filesort/i.test(extra)) {
      findings.push({ level: 'warn', title: `表 ${table} 使用 filesort`, detail: '排序无法利用索引顺序，数据量大时会在磁盘排序；尝试让 ORDER BY 与索引列顺序一致' })
    }
    if (/Using temporary/i.test(extra)) {
      findings.push({ level: 'warn', title: `表 ${table} 使用临时表`, detail: 'GROUP BY / DISTINCT / UNION 产生临时表，建议优化分组列或使用覆盖索引' })
    }
    if (/Using join buffer/i.test(extra)) {
      findings.push({ level: 'warn', title: `表 ${table} 使用 join buffer`, detail: '被驱动表缺少可用索引，只能走块嵌套循环；给关联列补索引可以明显提速' })
    }
    if (/DEPENDENT SUBQUERY/i.test(selectType)) {
      findings.push({ level: 'high', title: `相关子查询 ${table}`, detail: 'select_type=DEPENDENT SUBQUERY，外层每行都会执行一次；优先改写成 JOIN 或 EXISTS' })
    }
    if (/Using where; Using index$/i.test(extra)) {
      findings.push({ level: 'ok', title: `表 ${table} 覆盖索引`, detail: '查询只需要索引里的列，不需要回表，是个好状态' })
    }
  })

  return finish('MySQL EXPLAIN（表格）', steps, findings, { columns, rows })
}

/** ---------- PostgreSQL 文本树 ---------- */

const analyzePostgres = (lines: string[]): ExplainResult => {
  const steps: ExplainStep[] = []
  const findings: ExplainFinding[] = []
  const notes: string[] = []

  lines.forEach((line) => {
    const trimmed = line.trim()
    if (!trimmed || /^QUERY PLAN$/i.test(trimmed) || /^Planning Time/i.test(trimmed) || /^Execution Time/i.test(trimmed)) {
      if (/^Planning Time/i.test(trimmed) || /^Execution Time/i.test(trimmed)) notes.push(trimmed)
      return
    }
    const depth = Math.max(0, (line.length - line.trimStart().length) / 2 + (trimmed.startsWith('->') ? 0 : 0))
    const label = trimmed.replace(/^->\s*/, '')
    const nodeName = label.split(/\s+\(cost=/)[0].replace(/\s+\(actual.*$/, '')
    const costMatch = label.match(/\(cost=([\d.]+)\.\.([\d.]+)\s+rows=(\d+)\s+width=(\d+)\)/)
    const actualMatch = label.match(/\(actual time=[\d.]+\.\.([\d.]+)\s+rows=(\d+)\s+loops=(\d+)\)/)
    const estimatedRows = costMatch ? Number(costMatch[3]) : 0
    const actualRows = actualMatch ? Number(actualMatch[2]) * Number(actualMatch[3]) : 0

    steps.push({
      depth: Math.round(depth),
      label: nodeName.slice(0, 80),
      detail: [costMatch ? `cost ${costMatch[1]}..${costMatch[2]}` : '', estimatedRows ? `预估 ${estimatedRows} 行` : '', actualMatch ? `实际 ${actualRows} 行` : '']
        .filter(Boolean)
        .join(' · '),
      kind: /Scan/.test(nodeName) ? 'scan' : /Join/.test(nodeName) ? 'join' : /Sort/.test(nodeName) ? 'sort' : 'node',
    })

    if (/^Seq Scan/i.test(nodeName) && estimatedRows > 5000) {
      findings.push({
        level: 'high',
        title: `全表扫描：${nodeName}`,
        detail: `预估 ${estimatedRows} 行；若过滤条件确实只命中少量行，建议补索引或检查统计信息（ANALYZE）`,
      })
    } else if (/^Seq Scan/i.test(nodeName)) {
      findings.push({ level: 'info', title: `顺序扫描：${nodeName}`, detail: `预估 ${estimatedRows} 行，小表顺序扫描通常比走索引更快` })
    }
    if (/external merge\s+Disk/i.test(label)) {
      findings.push({ level: 'high', title: '排序溢出到磁盘', detail: 'Sort 用了 external merge Disk，说明 work_mem 不够；调大 work_mem 或减少排序数据量' })
    }
    if (/^Nested Loop/i.test(nodeName) && estimatedRows > 1000) {
      findings.push({ level: 'warn', title: `嵌套循环外层行数偏大：${nodeName}`, detail: `外层预估 ${estimatedRows} 行，内层会被反复探测；考虑改成 Hash Join 或在关联列上加索引` })
    }
    if (costMatch && actualMatch && estimatedRows > 0 && actualRows > 0) {
      const ratio = actualRows / estimatedRows
      if (ratio > 10 || ratio < 0.1) {
        findings.push({
          level: 'warn',
          title: `行数估算偏差大：${nodeName}`,
          detail: `预估 ${estimatedRows} 行，实际 ${actualRows} 行（${ratio > 1 ? `${ratio.toFixed(1)} 倍偏多` : `${(1 / ratio).toFixed(1)} 倍偏少`}），建议 ANALYZE 或检查是否有表达式索引/相关性`,
        })
      }
    }
    const removed = label.match(/Rows Removed by Filter:\s*(\d+)/)
    if (removed && Number(removed[1]) > 10000) {
      findings.push({ level: 'warn', title: `过滤掉大量行：${nodeName}`, detail: `Rows Removed by Filter=${removed[1]}，说明扫描后丢弃的行非常多，索引选择性可能不好` })
    }
  })

  if (!steps.length) throw new Error('没有识别到 PostgreSQL 执行计划节点，请粘贴 EXPLAIN (ANALYZE) 的完整输出')
  return finish('PostgreSQL EXPLAIN', steps, findings, { notes })
}

/** ---------- SQLite EXPLAIN QUERY PLAN ---------- */

const analyzeSqlite = (lines: string[]): ExplainResult => {
  const steps: ExplainStep[] = []
  const findings: ExplainFinding[] = []
  lines.forEach((line) => {
    if (!/SCAN|SEARCH|USE TEMP B-TREE|MULTI-INDEX/i.test(line)) return
    const detailIndex = line.indexOf('|')
    const text = (detailIndex >= 0 ? line.slice(detailIndex + 1) : line).trim()
    steps.push({ depth: 0, label: text.slice(0, 90), detail: '', kind: /SCAN/i.test(text) ? 'scan' : 'node' })
    if (/^SCAN/i.test(text) && !/USING/i.test(text)) {
      findings.push({ level: 'warn', title: 'SQLite 全表扫描', detail: `${text}：给 WHERE 里的列建索引通常可以变成 SEARCH ... USING INDEX` })
    }
    if (/USE TEMP B-TREE FOR ORDER BY/i.test(text)) {
      findings.push({ level: 'warn', title: 'SQLite 排序临时 B 树', detail: 'ORDER BY 无法利用索引，建议建与排序一致的复合索引' })
    }
    if (/USE TEMP B-TREE FOR GROUP BY/i.test(text)) {
      findings.push({ level: 'info', title: 'SQLite 分组临时 B 树', detail: 'GROUP BY 需要临时结构，若数据量大可考虑给分组列建索引' })
    }
  })
  if (!steps.length) throw new Error('没有识别到 SQLite 执行计划，请粘贴 EXPLAIN QUERY PLAN 的输出')
  return finish('SQLite EXPLAIN QUERY PLAN', steps, findings)
}

export function analyzeExplain(input: string): ExplainResult {
  const text = input.trim()
  if (!text) throw new Error('请粘贴执行计划输出')

  if (text.startsWith('{') || text.startsWith('[')) {
    let parsed: unknown
    try {
      parsed = JSON.parse(text)
    } catch (err) {
      throw new Error(`看起来是 JSON 但解析失败：${err instanceof Error ? err.message : '格式错误'}`)
    }
    const root = Array.isArray(parsed) ? parsed[0] : parsed
    const record = (root ?? {}) as Record<string, unknown>
    if (record.query_block) {
      const steps: ExplainStep[] = []
      const findings: ExplainFinding[] = []
      walkMysqlJson(record, 0, steps, findings)
      return finish('MySQL EXPLAIN FORMAT=JSON', steps, findings)
    }
    if (record.Plan) {
      const steps: ExplainStep[] = []
      const findings: ExplainFinding[] = []
      const visit = (node: Record<string, unknown>, depth: number) => {
        const nodeType = String(node['Node Type'] ?? 'Node')
        const rows = Number(node['Plan Rows'] ?? 0)
        const actual = Number(node['Actual Rows'] ?? 0)
        const cost = Number(node['Total Cost'] ?? 0)
        steps.push({
          depth,
          label: `${nodeType}${node['Relation Name'] ? ` on ${node['Relation Name']}` : ''}`,
          detail: [cost ? `cost ${cost}` : '', rows ? `预估 ${rows} 行` : '', actual ? `实际 ${actual} 行` : ''].filter(Boolean).join(' · '),
          kind: /Scan/.test(nodeType) ? 'scan' : /Join/.test(nodeType) ? 'join' : 'node',
        })
        if (/Seq Scan/.test(nodeType) && rows > 5000) {
          findings.push({ level: 'high', title: `全表扫描 ${node['Relation Name'] ?? ''}`, detail: `预估 ${rows} 行，建议补索引或 ANALYZE` })
        }
        const plans = node.Plans
        if (Array.isArray(plans)) plans.forEach((child) => child && typeof child === 'object' && visit(child as Record<string, unknown>, depth + 1))
      }
      visit(record.Plan as Record<string, unknown>, 0)
      return finish('PostgreSQL EXPLAIN (JSON)', steps, findings)
    }
    throw new Error('JSON 里既没有 query_block（MySQL）也没有 Plan（PostgreSQL），无法识别')
  }

  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '')

  if (/\(cost=[\d.]+\.\.[\d.]+/.test(text) || /^\s*->/m.test(text)) {
    return analyzePostgres(text.split(/\r?\n/))
  }
  if (/SCAN |SEARCH |USE TEMP B-TREE/.test(text) && !/select_type|access_type/i.test(text)) {
    return analyzeSqlite(lines)
  }
  const mysqlTable = analyzeMysqlTable(text.split(/\r?\n/))
  if (mysqlTable) return mysqlTable

  throw new Error('无法识别执行计划格式。支持：MySQL EXPLAIN 表格 / MySQL EXPLAIN FORMAT=JSON / PostgreSQL EXPLAIN / SQLite EXPLAIN QUERY PLAN')
}
