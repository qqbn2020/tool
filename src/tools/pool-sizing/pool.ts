/**
 * 连接池容量估算：利特尔法则 并发 = 到达速率 × 平均停留时间。
 */

export interface PoolOptions {
  qps: number
  /** 平均响应时间（ms） */
  avgLatencyMs: number
  /** P99 响应时间（ms），用于估算长尾占用 */
  p99LatencyMs: number
  /** 允许的排队等待（ms） */
  maxWaitMs: number
  /** 单连接内存占用（KB） */
  memoryPerConnectionKb: number
  /** 数据库/下游允许的最大连接数，0 表示未填 */
  serverMaxConnections: number
  /** 应用实例数 */
  instances: number
}

export interface PoolResult {
  theoreticalConcurrency: number
  totalConcurrency: number
  tailConcurrency: number
  recommendedMin: number
  recommendedMax: number
  totalConnections: number
  memoryMb: number
  utilizationAtAvg: number
  queueWarn: string | null
  serverIssue: string | null
  explanation: string[]
  warnings: string[]
}

const round = (value: number, digits = 1): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

export function sizePool(options: PoolOptions): PoolResult {
  const qps = options.qps
  const avg = options.avgLatencyMs
  const p99 = options.p99LatencyMs
  const wait = options.maxWaitMs
  const memKb = options.memoryPerConnectionKb
  const serverMax = options.serverMaxConnections
  const instances = Math.max(1, Math.floor(options.instances))

  if (!Number.isFinite(qps) || qps <= 0) throw new Error('QPS 必须大于 0')
  if (!Number.isFinite(avg) || avg <= 0) throw new Error('平均响应时间必须大于 0')
  if (!Number.isFinite(p99) || p99 < avg) throw new Error('P99 不能小于平均响应时间')
  if (!Number.isFinite(wait) || wait < 0) throw new Error('最大排队等待不能为负')
  if (!Number.isFinite(memKb) || memKb <= 0) throw new Error('单连接内存必须大于 0')

  // 利特尔法则：总并发 = QPS × 停留秒数；QPS 是全站口径，按实例均分
  const theoreticalTotal = qps * (avg / 1000)
  const tailTotal = qps * (p99 / 1000)
  const theoretical = theoreticalTotal / instances
  const tail = tailTotal / instances

  // 推荐：以平均并发为基线，留 20% 余量；上限覆盖长尾
  const recommendedMin = Math.max(2, Math.ceil(theoretical * 1.2))
  const recommendedMax = Math.max(recommendedMin, Math.ceil(Math.max(theoretical * 1.5, tail * 1.1)))

  const perInstance = recommendedMax
  const totalConnections = perInstance * instances
  const memoryMb = round((totalConnections * memKb) / 1024, 1)
  const utilization = (theoreticalTotal / Math.max(totalConnections, 1)) * 100

  let queueWarn: string | null = null
  if (utilization > 90) queueWarn = '按平均值算连接池已用 ' + round(utilization, 1) + '%，一旦有慢查询就会排队，建议上调池大小或加缓存'
  else if (utilization > 75) queueWarn = '平均占用 ' + round(utilization, 1) + '%，突发流量下容易排队（排队时间 ≈ ' + round(wait, 0) + 'ms 内可接受则问题不大）'

  let serverIssue: string | null = null
  if (serverMax > 0) {
    if (totalConnections > serverMax) {
      serverIssue = '总连接数 ' + totalConnections + ' 超过下游上限 ' + serverMax + '，会直接报 too many connections，需要降单实例池大小或加分库中间件'
    } else if (totalConnections > serverMax * 0.8) {
      serverIssue = '总连接数 ' + totalConnections + ' 已占用下游上限的 ' + round((totalConnections / serverMax) * 100, 0) + '%，建议给运维/监控留出余量'
    }
  }

  const explanation = [
    '利特尔法则：并发连接数 ≈ QPS × 平均响应时间。' + qps + ' QPS × ' + round(avg / 1000, 3) + ' s = ' + round(theoreticalTotal, 2) + ' 个并发（全站）',
    '按 ' + instances + ' 个实例均分，每实例约 ' + round(theoretical, 2) + ' 个并发；按 P99 ' + p99 + 'ms 算长尾是 ' + round(tail, 2) + ' 个',
    '推荐每实例 ' + recommendedMin + '–' + recommendedMax + ' 个连接，' + instances + ' 个实例合计 ' + totalConnections + ' 个，约 ' + memoryMb + ' MB 内存',
  ]

  const warnings: string[] = []
  if (avg > 1000) warnings.push('平均响应超过 1 秒，连接会被长时间占住，先优化慢查询比扩容更有效')
  if (p99 > avg * 10) warnings.push('P99 是平均值的 ' + round(p99 / avg, 1) + ' 倍，长尾明显，池太小时少量慢请求就能堵死整个池')
  if (recommendedMax > 50) warnings.push('单实例池超过 50 个连接后，数据库上下文切换开销会抵消并发收益，优先考虑缓存或读写分离')
  if (instances > 10) warnings.push(instances + ' 个实例各自持池，总连接数是乘出来的，扩容实例前先确认数据库连接上限')
  if (memKb > 4096) warnings.push('单连接内存 ' + memKb + 'KB 偏高，注意 MySQL 每连接缓冲（sort_buffer 等）是独立分配的')

  return {
    theoreticalConcurrency: round(theoretical, 2),
    totalConcurrency: round(theoreticalTotal, 2),
    tailConcurrency: round(tail, 2),
    recommendedMin,
    recommendedMax,
    totalConnections,
    memoryMb,
    utilizationAtAvg: round(utilization, 1),
    queueWarn,
    serverIssue,
    explanation,
    warnings: [...new Set(warnings)],
  }
}
