/**
 * 深翻页分析：LIMIT offset 的扫描代价、改写方案（游标分页 / 延迟关联 / 覆盖索引）。
 */

export interface PagerOptions {
  /** 总行数 */
  totalRows: number
  /** 每页条数 */
  pageSize: number
  /** 目标页码（从 1 开始） */
  page: number
  /** 主键或排序列名 */
  keyColumn: string
  /** 表名 */
  table: string
  /** 单行估算宽度（字节），用于估算回表量 */
  rowBytes: number
}

export interface PagerResult {
  offset: number
  scannedRows: number
  pages: number
  pageRatio: number
  level: '无压力' | '开始变慢' | '明显变慢' | '必须改写'
  estimatedMs: number
  rewriteAdvice: string[]
  sql: { label: string; code: string; note: string }[]
  warnings: string[]
}

const round = (value: number, digits = 2): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

/** 每行扫描的粗估耗时（微秒）：含索引遍历，不含回表 */
const US_PER_ROW = 0.6

export function analyzePagination(options: PagerOptions): PagerResult {
  const total = options.totalRows
  const size = options.pageSize
  const page = options.page
  const key = options.keyColumn.trim() || 'id'
  const table = options.table.trim() || 'your_table'
  const rowBytes = options.rowBytes

  if (!Number.isFinite(total) || total <= 0) throw new Error('总行数必须大于 0')
  if (!Number.isFinite(size) || size <= 0) throw new Error('每页条数必须大于 0')
  if (!Number.isFinite(page) || page < 1) throw new Error('页码从 1 开始')
  if (!Number.isFinite(rowBytes) || rowBytes <= 0) throw new Error('单行宽度必须大于 0')

  const pages = Math.max(1, Math.ceil(total / size))
  if (page > pages) throw new Error('页码超过总页数（' + pages + ' 页）')

  const offset = (page - 1) * size
  // MySQL 的 LIMIT offset,n：先按索引扫 offset+n 行，再丢弃前 offset 行
  const scannedRows = Math.min(total, offset + size)
  const pageRatio = scannedRows / total
  const estimatedMs = round((scannedRows * US_PER_ROW) / 1000, 2)

  const level: PagerResult['level'] =
    offset >= 100000 ? '必须改写' : offset >= 10000 ? '明显变慢' : offset >= 1000 ? '开始变慢' : '无压力'

  const rewriteAdvice: string[] = []
  if (level === '必须改写') {
    rewriteAdvice.push('offset 已达 ' + offset + '，MySQL 仍要扫过前 ' + offset + ' 行再丢弃，越翻越慢')
    rewriteAdvice.push('改成游标（keyset）分页：用上一页最后一行的排序键作为起点，扫描行数恒定为 pageSize')
    rewriteAdvice.push('如果必须支持跳页，用延迟关联：先用覆盖索引取出主键，再回表取字段')
  } else if (level === '明显变慢') {
    rewriteAdvice.push('offset ' + offset + ' 已经让单次查询多扫 ' + scannedRows + ' 行，考虑游标分页')
    rewriteAdvice.push('至少给排序字段建联合索引，让扫描走索引而不是全表')
  } else if (level === '开始变慢') {
    rewriteAdvice.push('当前还能接受，但要注意 ORDER BY 字段必须有索引，否则会触发 filesort')
  } else {
    rewriteAdvice.push('浅翻页没有问题，保持 ORDER BY 走索引即可')
  }
  rewriteAdvice.push('前端只提供「上一页 / 下一页」能天然规避深翻页，搜索引擎式的跳页才需要额外方案')

  const orderBy = key + ' DESC'
  const sql = [
    {
      label: '现在的写法',
      code: 'SELECT * FROM ' + table + ' ORDER BY ' + orderBy + ' LIMIT ' + size + ' OFFSET ' + offset + ';',
      note: '扫描约 ' + scannedRows + ' 行，丢弃前 ' + offset + ' 行',
    },
    {
      label: '游标分页（推荐）',
      code:
        '-- 第一页\nSELECT * FROM ' + table + ' ORDER BY ' + orderBy + ' LIMIT ' + size + ';\n\n-- 之后每页：传上一页最后一条的 ' +
        key +
        '\nSELECT * FROM ' +
        table +
        ' WHERE ' +
        key +
        ' < :lastKey ORDER BY ' +
        orderBy +
        ' LIMIT ' +
        size +
        ';',
      note: '扫描行数恒为 ' + size + '，与页码无关；要求排序键唯一（复合键要一起比较）',
    },
    {
      label: '延迟关联',
      code:
        'SELECT t.* FROM ' +
        table +
        ' t\nINNER JOIN (\n  SELECT ' +
        key +
        ' FROM ' +
        table +
        ' ORDER BY ' +
        orderBy +
        ' LIMIT ' +
        size +
        ' OFFSET ' +
        offset +
        '\n) AS page ON t.' +
        key +
        ' = page.' +
        key +
        '\nORDER BY t.' +
        orderBy +
        ';',
      note: '子查询只在索引上扫，回表只针对本页 ' + size + ' 行，省掉 ' + offset + ' 次无效回表',
    },
    {
      label: '按范围估算总数（避免 count(*)）',
      code:
        '-- 有 WHERE 条件又只要总数时\nSELECT COUNT(*) FROM ' +
        table +
        ' WHERE ...;\n-- 或者接受估算值（快很多）\nSELECT TABLE_ROWS FROM information_schema.TABLES\n WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = \'' +
        table +
        '\';',
      note: '深翻页场景下 count(*) 往往比取数据还慢，可考虑缓存总数或改用「是否还有下一页」判断',
    },
  ]

  const warnings: string[] = []
  if (offset > 0) warnings.push('回表数据量约 ' + round((size * rowBytes) / 1024, 1) + ' KB（仅本页 ' + size + ' 行），真正浪费的是被丢弃的 ' + offset + ' 行')
  if (level !== '无压力') warnings.push('SELECT * 会放大回表开销，只取需要的列能显著改善')
  if (page === pages && offset > 50000) warnings.push('最后一页永远是最慢的一次查询，监控里看到的长尾多半来自这里')

  return {
    offset,
    scannedRows,
    pages,
    pageRatio: round(pageRatio * 100, 2),
    level,
    estimatedMs,
    rewriteAdvice,
    sql,
    warnings,
  }
}
