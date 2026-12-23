export interface SseInput {
  /** 峰值在线连接数 */
  peakConnections: number
  /** 单连接驻留内存（KB），Node/Go 约 10~40，PHP-FPM 每连接占一个进程 */
  memoryKbPerConn: number
  /** 心跳间隔（秒） */
  heartbeatSeconds: number
  /** 每条心跳消息字节数 */
  heartbeatBytes: number
  /** 每条业务消息平均字节 */
  messageBytes: number
  /** 每连接平均每秒业务消息数 */
  messagesPerSec: number
  /** 单机可用内存（GB），只给长连接用 */
  memoryPerNodeGB: number
  /** 单机最大文件描述符/连接上限 */
  maxConnPerNode: number
  /** 网关空闲超时（秒），必须大于心跳间隔 */
  gatewayTimeoutSeconds: number
  /** 出口带宽（Mbps） */
  bandwidthMbps: number
}

export interface SseResult {
  /** 内存需求的连接数上限 */
  memoryCapConns: number
  /** 实际单机连接数（取内存与 fd 上限的最小值） */
  perNodeConns: number
  /** 所需节点数 */
  nodes: number
  /** 总内存需求（GB） */
  totalMemoryGB: number
  /** 心跳带宽（Mbps） */
  heartbeatMbps: number
  /** 业务消息带宽（Mbps） */
  messageMbps: number
  /** 总带宽（Mbps） */
  totalMbps: number
  /** 带宽占用率（0-1） */
  bandwidthShare: number
  /** 心跳是否会被网关提前掐断 */
  heartbeatSafe: boolean
  verdict: string
  warnings: string[]
}

const check = (value: number, min: number, max: number, name: string): number => {
  if (!Number.isFinite(value)) throw new Error(name + ' 必须是数字')
  if (value < min || value > max) throw new Error(name + ' 需在 ' + min + ' ~ ' + max + ' 之间')
  return value
}

export function planSseCapacity(input: SseInput): SseResult {
  const peakConnections = check(input.peakConnections, 1, 1e9, '峰值连接数')
  const memoryKbPerConn = check(input.memoryKbPerConn, 1, 1024 * 1024, '单连接内存')
  const heartbeatSeconds = check(input.heartbeatSeconds, 1, 3600, '心跳间隔')
  const heartbeatBytes = check(input.heartbeatBytes, 1, 1024 * 1024, '心跳字节')
  const messageBytes = check(input.messageBytes, 0, 1024 * 1024, '消息字节')
  const messagesPerSec = check(input.messagesPerSec, 0, 10000, '消息速率')
  const memoryPerNodeGB = check(input.memoryPerNodeGB, 0.1, 4096, '单机内存')
  const maxConnPerNode = check(input.maxConnPerNode, 100, 1e8, '单机连接上限')
  const gatewayTimeoutSeconds = check(input.gatewayTimeoutSeconds, 1, 86400, '网关超时')
  const bandwidthMbps = check(input.bandwidthMbps, 0.1, 1000000, '出口带宽')

  // 单机内存能撑的连接数（留 30% 给运行时与其他业务）
  const memoryCapConns = Math.floor((memoryPerNodeGB * 1024 * 1024 * 0.7) / memoryKbPerConn)
  const perNodeConns = Math.max(1, Math.min(memoryCapConns, maxConnPerNode))
  const nodes = Math.max(1, Math.ceil(peakConnections / perNodeConns))
  const totalMemoryGB = (peakConnections * memoryKbPerConn) / 1024 / 1024

  // 心跳：每连接每 interval 发一次 bytes
  const heartbeatBytesPerSec = (peakConnections * heartbeatBytes) / heartbeatSeconds
  const heartbeatMbps = (heartbeatBytesPerSec * 8) / 1e6
  const messageBytesPerSec = peakConnections * messagesPerSec * messageBytes
  const messageMbps = (messageBytesPerSec * 8) / 1e6
  const totalMbps = heartbeatMbps + messageMbps
  const bandwidthShare = totalMbps / bandwidthMbps
  const heartbeatSafe = gatewayTimeoutSeconds > heartbeatSeconds * 2

  const warnings: string[] = []
  if (!heartbeatSafe) warnings.push('网关空闲超时 ' + gatewayTimeoutSeconds + ' s 不大于心跳间隔的 2 倍，连接会被中间层静默掐断，客户端表现为"偶发断流"。')
  if (bandwidthShare > 0.7) warnings.push('带宽占用 ' + (bandwidthShare * 100).toFixed(0) + '%，长连接是常驻流量，突发消息会把出口打满。')
  if (memoryKbPerConn > 256) warnings.push('单连接 ' + memoryKbPerConn + ' KB 偏大：常见原因是每次推送都新建序列化对象或积累了未释放的缓冲。')
  if (peakConnections > perNodeConns * 10) warnings.push('需要 ' + nodes + ' 台机器，连接数已过万级，建议引入专门的推送网关（Go/Netty）而不是业务进程直接挂。')
  if (messagesPerSec > 1) warnings.push('每连接每秒 ' + messagesPerSec + ' 条消息，热点事件要合并批量推，否则 1 万连接就是每秒 ' + Math.round(peakConnections * messagesPerSec).toLocaleString() + ' 次写。')
  if (maxConnPerNode < memoryCapConns) warnings.push('单机连接上限 ' + maxConnPerNode + ' 先于内存成为瓶颈，检查 ulimit -n 与 somaxconn。')

  const verdict =
    '单机按 ' + memoryPerNodeGB + ' GB × 70% ÷ ' + memoryKbPerConn + ' KB 可挂 ' + Math.round(perNodeConns).toLocaleString() +
    ' 个连接，' + peakConnections.toLocaleString() + ' 个连接需 ' + nodes + ' 台；总内存约 ' + totalMemoryGB.toFixed(2) +
    ' GB，心跳 ' + heartbeatMbps.toFixed(2) + ' Mbps + 业务 ' + messageMbps.toFixed(2) + ' Mbps = ' + totalMbps.toFixed(2) +
    ' Mbps（占出口 ' + (bandwidthShare * 100).toFixed(0) + '%）。'

  return {
    memoryCapConns,
    perNodeConns,
    nodes,
    totalMemoryGB,
    heartbeatMbps,
    messageMbps,
    totalMbps,
    bandwidthShare,
    heartbeatSafe,
    verdict,
    warnings,
  }
}
