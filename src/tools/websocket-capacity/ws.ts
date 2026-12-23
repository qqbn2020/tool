/**
 * WebSocket 长连接容量估算：内存（连接缓冲 + 应用侧对象）、文件句柄、
 * 消息吞吐与心跳带宽。数值为经验模型，用于判断量级与选机器规格。
 */

export interface WsOptions {
  /** 目标连接数 */
  connections: number
  /** 单连接发送/接收缓冲（KB，内核 + 应用各一份） */
  bufferKb: number
  /** 每连接每秒消息数 */
  messagesPerSecond: number
  /** 平均消息字节数 */
  messageBytes: number
  /** 心跳间隔（秒） */
  heartbeatSeconds: number
  /** 心跳包字节数 */
  heartbeatBytes: number
  /** 单进程 fd 上限（ulimit -n） */
  fdLimit: number
  /** 单机内存（GB） */
  memoryGb: number
  /** 每连接应用对象开销（KB，框架层会话对象平均） */
  appObjectKb: number
}

export interface WsResult {
  totalMemoryGb: number
  memoryPerConnectionKb: number
  msgPerSecond: number
  broadcastBandwidthMbps: number
  heartbeatBandwidthMbps: number
  totalBandwidthMbps: number
  fdNeeded: number
  connectionsPerProcess: number
  processesNeeded: number
  memoryLimitConnections: number
  verdict: '内存充裕' | '内存吃紧' | '内存不足'
  warnings: string[]
}

const round = (value: number, digits = 1): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

export function planWebsocket(options: WsOptions): WsResult {
  const { connections, bufferKb, messagesPerSecond, messageBytes, heartbeatSeconds, heartbeatBytes, fdLimit, memoryGb, appObjectKb } = options

  if (!Number.isFinite(connections) || connections <= 0) throw new Error('连接数必须大于 0')
  if (!Number.isFinite(bufferKb) || bufferKb <= 0) throw new Error('连接缓冲必须大于 0')
  if (!Number.isFinite(messagesPerSecond) || messagesPerSecond < 0) throw new Error('消息频率不能为负')
  if (!Number.isFinite(messageBytes) || messageBytes <= 0) throw new Error('消息大小必须大于 0')
  if (!Number.isFinite(heartbeatSeconds) || heartbeatSeconds <= 0) throw new Error('心跳间隔必须大于 0')
  if (!Number.isFinite(fdLimit) || fdLimit <= 0) throw new Error('fd 上限必须大于 0')
  if (!Number.isFinite(memoryGb) || memoryGb <= 0) throw new Error('内存必须大于 0')

  // 每条连接：内核收发缓冲 ×2 + 应用缓冲 ×2 + 框架会话对象
  const memoryPerConnectionKb = bufferKb * 2 + appObjectKb
  const totalMemoryGb = round((memoryPerConnectionKb * connections) / (1024 * 1024), 2)
  const msgPerSecond = Math.round(connections * messagesPerSecond)
  const broadcastBandwidthMbps = round((msgPerSecond * messageBytes * 8) / (1024 * 1024), 1)
  const heartbeatBandwidthMbps = round((connections * 2 * heartbeatBytes * 8) / (heartbeatSeconds * 1024 * 1024), 2)
  const totalBandwidthMbps = round(broadcastBandwidthMbps + heartbeatBandwidthMbps, 1)

  // 每个连接占 1 个 fd，另留 100 个给监听/日志/管道
  const fdNeeded = connections + 100
  const connectionsPerProcess = Math.max(1, Math.floor((fdLimit - 100) / 1))
  const processesNeeded = Math.ceil(connections / connectionsPerProcess)
  // 留 30% 内存给 GC/其他服务
  const memoryLimitConnections = Math.floor((memoryGb * 1024 * 1024 * 0.7) / memoryPerConnectionKb)

  const verdict: WsResult['verdict'] =
    connections <= memoryLimitConnections * 0.7 ? '内存充裕' : connections <= memoryLimitConnections ? '内存吃紧' : '内存不足'

  const warnings: string[] = []
  if (connections > memoryLimitConnections) warnings.push('按 ' + memoryGb + ' GB 内存最多承载约 ' + memoryLimitConnections.toLocaleString() + ' 条连接，当前目标超了 ' + (connections - memoryLimitConnections).toLocaleString() + ' 条')
  if (fdNeeded > fdLimit) warnings.push('需要 ' + fdNeeded.toLocaleString() + ' 个文件句柄，超过 ulimit -n ' + fdLimit.toLocaleString() + '；要拆多进程或调大 limits.conf')
  if (broadcastBandwidthMbps > 500) warnings.push('消息带宽 ' + broadcastBandwidthMbps + ' Mbps 已接近千兆网卡上限，广播场景务必做分房间/分片')
  if (messagesPerSecond > 5) warnings.push('每连接每秒 ' + messagesPerSecond + ' 条消息属于高频推送，注意单机事件循环压力与客户端的合并渲染')
  if (heartbeatSeconds > 120) warnings.push('心跳间隔 ' + heartbeatSeconds + ' 秒过长，Nginx 默认 60s 会主动断开空闲连接（需调 proxy_read_timeout）')
  if (bufferKb > 64) warnings.push('单连接缓冲 ' + bufferKb + ' KB 偏大，十万连接会吃掉几十 GB，按消息体实际大小收敛')

  return {
    totalMemoryGb,
    memoryPerConnectionKb,
    msgPerSecond,
    broadcastBandwidthMbps,
    heartbeatBandwidthMbps,
    totalBandwidthMbps,
    fdNeeded,
    connectionsPerProcess,
    processesNeeded,
    memoryLimitConnections,
    verdict,
    warnings: [...new Set(warnings)],
  }
}
