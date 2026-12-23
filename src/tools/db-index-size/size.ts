export interface IndexSizeInput {
  /** 表行数 */
  rowCount: number
  /** 每行数据平均字节（不含索引） */
  rowBytes: number
  /** 二级索引数量 */
  secondaryIndexes: number
  /** 索引列平均字节（含主键后缀） */
  keyBytes: number
  /** 页填充率（0.3~1），随机插入约 0.5~0.7，自增顺序插入约 0.9 */
  fillFactor: number
  /** 每日插入行数 */
  dailyInserts: number
  /** 每日更新行数 */
  dailyUpdates: number
  /** 每日删除行数 */
  dailyDeletes: number
  /** 页大小（字节） */
  pageBytes: number
  /** buffer pool 大小（GB） */
  bufferPoolGB: number
}

export interface IndexSizeResult {
  /** 聚簇索引（表数据）大小（GB） */
  clusteredGB: number
  /** 单个二级索引大小（GB） */
  perIndexGB: number
  /** 全部二级索引大小（GB） */
  secondaryTotalGB: number
  /** 表总大小（GB） */
  totalGB: number
  /** 索引占表体积比例（0-1） */
  indexShare: number
  /** 写放大倍数 */
  writeAmplification: number
  /** 每页可容纳行数 */
  rowsPerPage: number
  /** B+ 树大致层数 */
  treeHeight: number
  /** 每日新增数据量（GB） */
  dailyGrowthGB: number
  /** buffer pool 能否装下整表（0-1 为覆盖率） */
  bufferCoverage: number
  verdict: string
  warnings: string[]
}

const PAGE_OVERHEAD = 5 + 2 // 记录头 + 页目录槽

const check = (value: number, min: number, max: number, name: string): number => {
  if (!Number.isFinite(value)) throw new Error(name + ' 必须是数字')
  if (value < min || value > max) throw new Error(name + ' 需在 ' + min + ' ~ ' + max + ' 之间')
  return value
}

export function estimateIndexSize(input: IndexSizeInput): IndexSizeResult {
  const rowCount = check(input.rowCount, 1, 1e12, '表行数')
  const rowBytes = check(input.rowBytes, 8, 1024 * 1024, '每行字节')
  const secondaryIndexes = check(input.secondaryIndexes, 0, 64, '二级索引数')
  const keyBytes = check(input.keyBytes, 2, 16384, '索引列字节')
  const fillFactor = check(input.fillFactor, 0.2, 1, '页填充率')
  const dailyInserts = check(input.dailyInserts, 0, 1e12, '每日插入')
  const dailyUpdates = check(input.dailyUpdates, 0, 1e12, '每日更新')
  const dailyDeletes = check(input.dailyDeletes, 0, 1e12, '每日删除')
  const pageBytes = check(input.pageBytes, 1024, 65536, '页大小')
  const bufferPoolGB = check(input.bufferPoolGB, 0.0625, 8192, 'buffer pool')

  const GB = 1024 ** 3
  // 二级索引叶子节点除索引列外还要存 6 字节主键引用 + 页指针等
  const perIndexRowBytes = keyBytes + 6 + 8
  const rowsPerPage = Math.max(1, Math.floor((pageBytes * fillFactor) / (rowBytes + PAGE_OVERHEAD)))

  const clusteredGB = (rowCount * (rowBytes + PAGE_OVERHEAD)) / fillFactor / GB
  const perIndexGB = (rowCount * perIndexRowBytes) / fillFactor / GB
  const secondaryTotalGB = perIndexGB * secondaryIndexes
  const totalGB = clusteredGB + secondaryTotalGB
  const indexShare = totalGB > 0 ? secondaryTotalGB / totalGB : 0

  // 写放大：插入一行，聚簇索引写一次，每个二级索引各写一次
  const writePerRow = rowBytes + PAGE_OVERHEAD + secondaryIndexes * perIndexRowBytes
  const writeAmplification = writePerRow / Math.max(1, rowBytes)

  // B+ 树层数：单个 16K 页能放多少指针
  const branchFactor = Math.max(2, Math.floor(pageBytes / 14))
  let treeHeight = 1
  let capacity = rowsPerPage
  while (capacity < rowCount && treeHeight < 6) {
    capacity *= branchFactor
    treeHeight += 1
  }

  const dailyGrowthGB = (dailyInserts * (rowBytes + secondaryIndexes * perIndexRowBytes + PAGE_OVERHEAD)) / fillFactor / GB
  const bufferCoverage = totalGB > 0 ? bufferPoolGB / totalGB : 0

  const warnings: string[] = []
  if (secondaryIndexes > 6) warnings.push('单表 ' + secondaryIndexes + ' 个二级索引偏多：每次写入都要维护全部索引，写放大已达 ' + writeAmplification.toFixed(1) + ' 倍。')
  if (indexShare > 0.6) warnings.push('索引占了表体积的 ' + (indexShare * 100).toFixed(0) + '%，比数据本身还大，检查是否有低基数或重复前缀索引。')
  if (writeAmplification > 3) warnings.push('写放大 ' + writeAmplification.toFixed(1) + ' 倍：一条 INSERT 实际要写 ' + (writePerRow / 1024).toFixed(2) + ' KB，SSD 寿命与写入延迟都会受影响。')
  if (bufferCoverage < 0.3) warnings.push('buffer pool 只能覆盖 ' + (bufferCoverage * 100).toFixed(0) + '% 的表，热数据放不下会导致大量随机 IO。')
  if (fillFactor > 0.9) warnings.push('填充率 0.9 只适合自增主键顺序插入；随机主键（如 UUID）会导致页分裂，实际填充率约 0.5~0.7。')
  if (keyBytes > 512) warnings.push('索引列平均 ' + keyBytes + ' 字节偏宽（长 VARCHAR 或组合索引过长），建议改用前缀索引或哈希列。')
  if (dailyUpdates > dailyInserts * 5 && dailyUpdates > 0) warnings.push('更新量远超插入量，注意 InnoDB 的更新是删除+插入语义，索引维护代价会被放大。')
  if (dailyDeletes > dailyInserts && dailyDeletes > 0) warnings.push('删除量大于插入量，会产生大量可复用空洞，长期需关注表膨胀与 OPTIMIZE 时机。')

  const verdict =
    '表数据约 ' + clusteredGB.toFixed(2) + ' GB，' + secondaryIndexes + ' 个二级索引每个约 ' + perIndexGB.toFixed(2) + ' GB，索引合计 ' +
    secondaryTotalGB.toFixed(2) + ' GB，表总量 ' + totalGB.toFixed(2) + ' GB（索引占 ' + (indexShare * 100).toFixed(0) +
    '%）；每页存 ' + rowsPerPage + ' 行，B+ 树约 ' + treeHeight + ' 层，写放大 ' + writeAmplification.toFixed(1) +
    ' 倍，buffer pool 覆盖率 ' + (bufferCoverage * 100).toFixed(0) + '%。'

  return {
    clusteredGB,
    perIndexGB,
    secondaryTotalGB,
    totalGB,
    indexShare,
    writeAmplification,
    rowsPerPage,
    treeHeight,
    dailyGrowthGB,
    bufferCoverage,
    verdict,
    warnings,
  }
}
