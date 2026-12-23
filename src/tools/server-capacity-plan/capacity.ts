export interface CapacityInput {
  /** 峰值 QPS */
  peakQps: number
  /** 平均响应时间（ms），含等待后端 */
  avgLatencyMs: number
  /** 单请求消耗的 CPU 时间（ms） */
  cpuMsPerRequest: number
  /** 单机可用核数 */
  coresPerNode: number
  /** 目标 CPU 利用率（0-1） */
  targetUtilization: number
  /** 冗余系数（1.5 = 留 50% 余量应对故障与突发） */
  redundancy: number
  /** 平均响应体大小（KB） */
  responseKb: number
  /** 单请求 DB 查询次数 */
  dbQueriesPerRequest: number
  /** 单查询平均耗时（ms） */
  dbMsPerQuery: number
}

export interface CapacityResult {
  /** Little 定律：并发 = QPS × 延迟 */
  concurrency: number
  /** 单机可持续 QPS */
  qpsPerNode: number
  /** 计算的节点数（含冗余） */
  nodes: number
  /** 故障时剩余节点能否扛住（去掉 1 台） */
  survivesNodeLoss: boolean
  /** 每秒 CPU 需求（核·秒/秒） */
  cpuDemand: number
  /** 每秒 CPU 供给（核） */
  cpuSupply: number
  /** 带宽（Mbps） */
  bandwidthMbps: number
  /** 每秒 DB 查询数 */
  dbQps: number
  /** 单请求花在 DB 上的时间占比（0-1） */
  dbTimeShare: number
  verdict: string
  warnings: string[]
}

const check = (value: number, min: number, max: number, name: string): number => {
  if (!Number.isFinite(value)) throw new Error(name + ' 必须是数字')
  if (value < min || value > max) throw new Error(name + ' 需在 ' + min + ' ~ ' + max + ' 之间')
  return value
}

export function planCapacity(input: CapacityInput): CapacityResult {
  const peakQps = check(input.peakQps, 0.001, 1e8, '峰值 QPS')
  const avgLatencyMs = check(input.avgLatencyMs, 0.1, 600000, '平均响应时间')
  const cpuMsPerRequest = check(input.cpuMsPerRequest, 0.01, 60000, '单请求 CPU 时间')
  const coresPerNode = check(input.coresPerNode, 1, 512, '单机核数')
  const targetUtilization = check(input.targetUtilization, 0.1, 1, '目标利用率')
  const redundancy = check(input.redundancy, 1, 10, '冗余系数')
  const responseKb = check(input.responseKb, 0, 1024 * 1024, '响应体大小')
  const dbQueriesPerRequest = check(input.dbQueriesPerRequest, 0, 1000, 'DB 查询次数')
  const dbMsPerQuery = check(input.dbMsPerQuery, 0, 60000, '单查询耗时')

  const concurrency = (peakQps * avgLatencyMs) / 1000

  // 单机 QPS = 核数 × 利用率 × 1000 / 每请求 CPU 毫秒
  const qpsPerNode = (coresPerNode * targetUtilization * 1000) / cpuMsPerRequest
  const nodes = Math.max(1, Math.ceil((peakQps * redundancy) / Math.max(0.0001, qpsPerNode)))
  const survivesNodeLoss = nodes >= 2 && (nodes - 1) * qpsPerNode >= peakQps

  const cpuDemand = (peakQps * cpuMsPerRequest) / 1000
  const cpuSupply = nodes * coresPerNode
  const bandwidthMbps = (peakQps * responseKb * 1024 * 8) / 1e6
  const dbQps = peakQps * dbQueriesPerRequest
  const dbTimeShare = avgLatencyMs > 0 ? Math.min(1, (dbQueriesPerRequest * dbMsPerQuery) / avgLatencyMs) : 0

  const warnings: string[] = []
  if (concurrency > 5000) warnings.push('并发 ' + Math.round(concurrency) + ' 偏高：先确认耗时里有多少是排队等待，别用扩机器掩盖慢查询。')
  if (dbTimeShare > 0.7) warnings.push('响应时间里有 ' + (dbTimeShare * 100).toFixed(0) + '% 花在数据库上，扩应用实例几乎无效，应先加索引/缓存/读写分离。')
  if (dbQps > 20000) warnings.push('DB 侧需要承接 ' + Math.round(dbQps).toLocaleString() + ' QPS，单实例 MySQL 通常 3k~8k 就到瓶颈，考虑缓存、分库或读写分离。')
  if (!survivesNodeLoss && nodes > 1) warnings.push('节点数 ' + nodes + '，挂一台就吃不下峰值，建议再 +1 或降低单机目标利用率。')
  if (targetUtilization > 0.8) warnings.push('目标利用率 ' + (targetUtilization * 100).toFixed(0) + '% 过高，排队延迟会在 80% 之后非线性上升（经验值 60~70% 最稳）。')
  if (bandwidthMbps > 1000) warnings.push('出口带宽需 ' + bandwidthMbps.toFixed(0) + ' Mbps，超过 1 Gbps 建议走 CDN 或对象存储分流。')
  if (cpuMsPerRequest > 200) warnings.push('单请求 CPU ' + cpuMsPerRequest + ' ms 偏重，先 profile；PHP 场景常见是重复序列化、无缓存的正则或大数组拷贝。')

  const verdict =
    '峰值 ' + peakQps + ' QPS × ' + avgLatencyMs + ' ms ⇒ 瞬时并发约 ' + Math.round(concurrency) + ' 个请求。' +
    '单机（' + coresPerNode + ' 核，目标利用率 ' + (targetUtilization * 100).toFixed(0) + '%）约 ' + Math.round(qpsPerNode) + ' QPS，' +
    '按 ' + redundancy + ' 倍冗余需 ' + nodes + ' 台；CPU 需求 ' + cpuDemand.toFixed(2) + ' 核，供给 ' + cpuSupply + ' 核，' +
    '出口带宽约 ' + bandwidthMbps.toFixed(1) + ' Mbps。'

  return {
    concurrency,
    qpsPerNode,
    nodes,
    survivesNodeLoss,
    cpuDemand,
    cpuSupply,
    bandwidthMbps,
    dbQps,
    dbTimeShare,
    verdict,
    warnings,
  }
}
