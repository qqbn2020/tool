/**
 * 索引选择率评估：selectivity = 去重值数 / 总行数，用「平均命中行数」判断索引是否划算。
 */

export interface ColumnInput {
  name: string
  distinct: number
  /** 是否可能为 NULL 的比例（0-100），可选 */
  nullPercent?: number
  /** 是否常用于等值查询 */
  equality: boolean
  /** 是否常用于范围/排序 */
  range: boolean
}

export interface ColumnReport {
  name: string
  selectivity: number
  avgRowsPerValue: number
  verdict: '很适合' | '可用' | '收益低' | '基本没用'
  score: number
  advice: string
}

export interface SelectivityResult {
  columns: ColumnReport[]
  bestSingle: string | null
  composite?: { columns: string[]; selectivity: number; avgRowsPerValue: number; advice: string }
  warnings: string[]
}

const round = (value: number, digits = 4): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

const judge = (avgRows: number, selectivity: number, equality: boolean, range: boolean): { verdict: ColumnReport['verdict']; score: number } => {
  let score = 0
  if (selectivity >= 0.9) score += 40
  else if (selectivity >= 0.5) score += 30
  else if (selectivity >= 0.2) score += 20
  else if (selectivity >= 0.05) score += 10
  if (avgRows <= 10) score += 40
  else if (avgRows <= 100) score += 30
  else if (avgRows <= 1000) score += 15
  if (equality) score += 15
  if (range) score += 5
  const verdict: ColumnReport['verdict'] = score >= 70 ? '很适合' : score >= 50 ? '可用' : score >= 30 ? '收益低' : '基本没用'
  return { verdict, score: Math.min(100, score) }
}

export function evaluateSelectivity(rows: number, columns: ColumnInput[], compositeNames?: string[]): SelectivityResult {
  if (!Number.isFinite(rows) || rows <= 0) throw new Error('表行数必须大于 0')
  if (!columns.length) throw new Error('至少填一个字段')
  const warnings: string[] = []

  const reports: ColumnReport[] = columns.map((column) => {
    if (!Number.isFinite(column.distinct) || column.distinct < 1) throw new Error('字段 ' + column.name + ' 的去重值数必须大于 0')
    if (column.distinct > rows) throw new Error('字段 ' + column.name + ' 的去重值数不能超过表行数')
    const selectivity = column.distinct / rows
    const avgRows = rows / column.distinct
    const { verdict, score } = judge(avgRows, selectivity, column.equality, column.range)
    let advice = ''
    if (verdict === '很适合') advice = '建普通索引即可，等值查询基本能直接定位到少量行'
    else if (verdict === '可用') advice = '可以考虑建，但单独使用效果一般，更适合放进联合索引的前缀或配合覆盖索引'
    else if (verdict === '收益低') advice = '单列索引收益有限，优化器可能直接放弃使用；建议和其它高选择率字段组联合索引'
    else advice = '几乎没有区分度（如性别、状态位），不建议单独建索引，可做联合索引的尾部或直接用位图/缓存'
    if (column.range) advice += '；范围查询时索引仍能减少扫描，但排序/回表成本要看覆盖情况'
    if ((column.nullPercent ?? 0) > 30) advice += '；NULL 比例偏高，注意 MySQL 索引对 NULL 的处理与统计误差'
    return { name: column.name, selectivity: round(selectivity), avgRowsPerValue: round(avgRows, 2), verdict, score, advice }
  })

  const sorted = reports.slice().sort((a, b) => b.selectivity - a.selectivity)
  const bestSingle = sorted[0]?.name ?? null

  let composite: SelectivityResult['composite']
  const picked = (compositeNames ?? []).map((name) => columns.find((column) => column.name === name)).filter((item): item is ColumnInput => Boolean(item))
  if (picked.length >= 2) {
    // 联合去重值 ≈ 各列去重值之积（独立假设），但不会超过表行数
    const product = picked.reduce((acc, column) => acc * column.distinct, 1)
    const combinedDistinct = Math.min(rows, product)
    const combinedSelectivity = combinedDistinct / rows
    const avgRows = rows / combinedDistinct
    const ordered = picked
      .map((column) => ({ column, selectivity: column.distinct / rows }))
      .sort((a, b) => b.selectivity - a.selectivity)
      .map((item) => item.column.name)
    composite = {
      columns: ordered,
      selectivity: round(combinedSelectivity),
      avgRowsPerValue: round(avgRows, 2),
      advice:
        '联合索引字段顺序建议：' +
        ordered.join(' → ') +
        '（等值在前、范围在后）；联合后每组值预计命中约 ' +
        round(avgRows, 2) +
        ' 行，' +
        (avgRows <= 50
          ? '已经很精准，若查询只用到这几列可以做成覆盖索引，省掉回表'
          : '仍偏多，说明这些条件组合起来区分度不够，考虑加更细的维度或改写查询'),
    }
  }

  const lowCount = reports.filter((report) => report.verdict === '基本没用' || report.verdict === '收益低').length
  if (lowCount === reports.length) warnings.push('所有字段区分度都偏低，单列索引帮助不大，优先考虑联合索引或改写查询')
  if (reports.some((report) => report.selectivity < 0.01)) warnings.push('存在选择率低于 1% 的字段，MySQL 优化器可能因统计信息误差而不走索引')
  if (rows > 10000000) warnings.push('表已过千万行，除了索引还应关注分区、归档与冷热分离')

  return { columns: reports, bestSingle, composite, warnings: [...new Set(warnings)] }
}
