export interface ConnMemInput {
  /** 当前 max_connections */
  maxConnections: number
  /** 每连接线程栈等固定开销（KB） */
  threadStackKb: number
  /** sort_buffer_size（KB） */
  sortBufferKb: number
  /** join_buffer_size（KB） */
  joinBufferKb: number
  /** read_buffer_size（KB） */
  readBufferKb: number
  /** read_rnd_buffer_size（KB） */
  readRndKb: number
  /** binlog_cache_size（KB） */
  binlogCacheKb: number
  /** net_buffer_length（KB） */
  netBufferKb: number
  /** buffer 实际占用比例（0-1），保守 1.0，正常 0.5，多数连接只用到小 buffer */
  bufferUsageRatio: number
  /** innodb_buffer_pool_size（GB） */
  bufferPoolGB: number
  /** 其他全局内存：key_buffer、临时表、performance_schema 等（GB） */
  globalOtherGB: number
  /** 实例物理内存（GB） */
  physicalGB: number
  /** 应用侧：应用实例数 */
  appInstances: number
  /** 应用侧：每实例连接池大小 */
  poolPerInstance: number
}

export interface ConnMemResult {
  /** 每连接理论最大内存（KB） */
  perConnMaxKb: number
  /** 每连接按比例折算后的内存（KB） */
  perConnKb: number
  /** 所有连接总内存（GB） */
  connsGB: number
  /** 峰值总需求（GB） */
  totalGB: number
  /** 内存占用比例（0-1） */
  share: number
  /** 当前 max_connections 是否安全 */
  safe: boolean
  /** 建议 max_connections */
  recommendedMaxConnections: number
  /** 应用侧实际需要连接数 */
  appDemand: number
  verdict: string
  warnings: string[]
}

const GB = 1024 * 1024

const check = (value: number, min: number, max: number, name: string): number => {
  if (!Number.isFinite(value)) throw new Error(name + ' 必须是数字')
  if (value < min || value > max) throw new Error(name + ' 需在 ' + min + ' ~ ' + max + ' 之间')
  return value
}

export function planConnMemory(input: ConnMemInput): ConnMemResult {
  const maxConnections = check(input.maxConnections, 1, 100000, 'max_connections')
  const threadStackKb = check(input.threadStackKb, 64, 32768, '线程栈开销')
  const sortBufferKb = check(input.sortBufferKb, 32, 1024 * 1024, 'sort_buffer_size')
  const joinBufferKb = check(input.joinBufferKb, 0, 1024 * 1024, 'join_buffer_size')
  const readBufferKb = check(input.readBufferKb, 0, 1024 * 1024, 'read_buffer_size')
  const readRndKb = check(input.readRndKb, 0, 1024 * 1024, 'read_rnd_buffer_size')
  const binlogCacheKb = check(input.binlogCacheKb, 0, 1024 * 1024, 'binlog_cache_size')
  const netBufferKb = check(input.netBufferKb, 0, 1024 * 1024, 'net_buffer_length')
  const bufferUsageRatio = check(input.bufferUsageRatio, 0.05, 1, 'buffer 占用比例')
  const bufferPoolGB = check(input.bufferPoolGB, 0, 4096, 'buffer pool')
  const globalOtherGB = check(input.globalOtherGB, 0, 4096, '其他全局内存')
  const physicalGB = check(input.physicalGB, 0.1, 8192, '物理内存')
  const appInstances = check(input.appInstances, 1, 100000, '应用实例数')
  const poolPerInstance = check(input.poolPerInstance, 1, 100000, '连接池大小')

  const perConnMaxKb = threadStackKb + sortBufferKb + joinBufferKb + readBufferKb + readRndKb + binlogCacheKb + netBufferKb * 2
  const perConnKb = threadStackKb + (perConnMaxKb - threadStackKb) * bufferUsageRatio
  const connsGB = (maxConnections * perConnKb) / GB
  const totalGB = connsGB + bufferPoolGB + globalOtherGB
  const share = totalGB / physicalGB
  const safe = share <= 0.9

  // 建议连接数：留 10% 给系统与其他进程
  const availableGB = Math.max(0.1, physicalGB * 0.9 - bufferPoolGB - globalOtherGB)
  const recommendedMaxConnections = Math.max(10, Math.floor((availableGB * GB) / Math.max(1, perConnKb)))
  const appDemand = appInstances * poolPerInstance

  const warnings: string[] = []
  if (!safe) warnings.push('峰值内存 ' + totalGB.toFixed(1) + ' GB 已占物理内存的 ' + (share * 100).toFixed(0) + '%，一旦所有连接同时执行排序/关联就会 OOM 被 kill。')
  if (appDemand > maxConnections) warnings.push('应用侧需要 ' + appDemand + ' 个连接，超过 max_connections ' + maxConnections + '，高峰期必然出现 Too many connections。')
  if (recommendedMaxConnections < appDemand) warnings.push('安全前提下只能开 ' + recommendedMaxConnections + ' 个连接，但应用要 ' + appDemand + ' 个；要么减小连接池，要么降低 buffer 配置。')
  if (sortBufferKb > 1024) warnings.push('sort_buffer_size ' + sortBufferKb + ' KB 偏大：这是每连接按需分配，不是共享缓冲，大值乘连接数就是灾难。')
  if (joinBufferKb > 512) warnings.push('join_buffer_size ' + joinBufferKb + ' KB 偏大，多表 JOIN 的每条连接会各占一份；先加索引比调大它有用得多。')
  if (bufferPoolGB > physicalGB * 0.7) warnings.push('buffer pool 已占物理内存 ' + ((bufferPoolGB / physicalGB) * 100).toFixed(0) + '%，留给连接的余量很少。')
  if (perConnMaxKb > 4096) warnings.push('单连接理论上限 ' + (perConnMaxKb / 1024).toFixed(1) + ' MB，属于高风险配置，建议所有 per-session buffer 控制在 2 MB 以内。')
  if (appInstances >= 4 && poolPerInstance >= 50) warnings.push('连接池 ' + appInstances + ' × ' + poolPerInstance + '，连接数与实例数线性增长；考虑上 ProxySQL 或调小单池。')

  const verdict =
    '单连接约 ' + (perConnKb / 1024).toFixed(1) + ' MB（理论上限 ' + (perConnMaxKb / 1024).toFixed(1) + ' MB），' + maxConnections +
    ' 个连接共 ' + connsGB.toFixed(1) + ' GB，加 buffer pool ' + bufferPoolGB + ' GB 与其他 ' + globalOtherGB + ' GB 合计 ' +
    totalGB.toFixed(1) + ' GB，占物理内存 ' + (share * 100).toFixed(0) + '%（' + (safe ? '安全' : '超限') +
    '）；按 90% 内存安全线，建议 max_connections = ' + recommendedMaxConnections + '。'

  return {
    perConnMaxKb,
    perConnKb,
    connsGB,
    totalGB,
    share,
    safe,
    recommendedMaxConnections,
    appDemand,
    verdict,
    warnings,
  }
}
