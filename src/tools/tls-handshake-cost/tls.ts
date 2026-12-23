export type TlsVersion = '1.2' | '1.3'
export type Resumption = 'none' | 'session' | 'ticket' | 'zero-rtt'

export interface TlsInput {
  /** 每秒新建连接数 */
  newConnectionsPerSec: number
  /** 往返时延（ms） */
  rttMs: number
  version: TlsVersion
  resumption: Resumption
  /** 是否开启 OCSP Stapling */
  ocspStapling: boolean
  /** 是否启用 HTTP/2 或 HTTP/3（多路复用，减少新建连接） */
  multiplexing: boolean
  /** 单次完整握手的服务端 CPU 时间（ms），ECDSA 约 0.3，RSA2048 约 2 */
  cpuMsPerHandshake: number
  /** 服务器可用核数 */
  cores: number
}

export interface TlsResult {
  /** 握手需要几个 RTT（不含 TCP 建连） */
  tlsRtts: number
  /** 含 TCP 建连的总 RTT */
  totalRtts: number
  /** 单连接握手延迟（ms） */
  handshakeLatencyMs: number
  /** 每秒 CPU 消耗（核·毫秒/秒） */
  cpuMsPerSec: number
  /** CPU 核占用 */
  coresUsed: number
  /** CPU 占比（0-1） */
  cpuShare: number
  /** 复用省下的 RTT 数 */
  savedRtts: number
  /** 若关闭复用，延迟会多多少（ms） */
  extraLatencyWithoutResumption: number
  verdict: string
  warnings: string[]
}

const check = (value: number, min: number, max: number, name: string): number => {
  if (!Number.isFinite(value)) throw new Error(name + ' 必须是数字')
  if (value < min || value > max) throw new Error(name + ' 需在 ' + min + ' ~ ' + max + ' 之间')
  return value
}

export function computeTlsCost(input: TlsInput): TlsResult {
  const newConnectionsPerSec = check(input.newConnectionsPerSec, 0, 1e8, '每秒新建连接')
  const rttMs = check(input.rttMs, 0.1, 5000, 'RTT')
  const cpuMsPerHandshake = check(input.cpuMsPerHandshake, 0.01, 1000, '单次握手 CPU 时间')
  const cores = check(input.cores, 1, 512, '核数')

  // TLS 1.3 完整握手 1-RTT；TLS 1.2 完整握手 2-RTT
  const fullRtts = input.version === '1.3' ? 1 : 2
  // 会话复用：1.3 的 PSK 恢复 0-RTT（ticket+early data）或 1-RTT；1.2 的 session/ticket 恢复 1-RTT
  let tlsRtts = fullRtts
  if (input.resumption === 'zero-rtt' && input.version === '1.3') tlsRtts = 0
  else if (input.resumption === 'session' || input.resumption === 'ticket') tlsRtts = 1

  // TCP 三次握手本身 1 RTT
  const totalRtts = tlsRtts + 1
  const handshakeLatencyMs = totalRtts * rttMs

  const cpuMsPerSec = newConnectionsPerSec * cpuMsPerHandshake
  const coresUsed = cpuMsPerSec / 1000
  const cpuShare = coresUsed / cores

  const savedRtts = fullRtts - tlsRtts
  const extraLatencyWithoutResumption = savedRtts * rttMs

  const warnings: string[] = []
  if (input.resumption === 'none') warnings.push('未启用会话复用：每个新连接都要完整握手，TLS 1.2 下多付 ' + extraLatencyWithoutResumption + ' ms。')
  if (input.resumption === 'zero-rtt') warnings.push('0-RTT 有重放风险（early data 可被重放攻击），只对幂等 GET 开启，且不适用于支付等写操作。')
  if (!input.ocspStapling) warnings.push('未开 OCSP Stapling：客户端需额外请求吊销状态，可能多 1 个 RTT 甚至阻塞首屏。')
  if (!input.multiplexing) warnings.push('未启用 HTTP/2/3：每个资源一个连接，新建连接数是多路复用场景的数十倍，握手开销会被放大。')
  if (cpuShare > 0.5) warnings.push('握手 CPU 已占用 ' + (cpuShare * 100).toFixed(0) + '% 核心，建议换 ECDSA 证书、开 session ticket 或上 TLS 卸载。')
  if (cpuMsPerHandshake > 1.5) warnings.push('单次握手 ' + cpuMsPerHandshake + ' ms 偏重，多为 RSA2048；ECDSA P-256 通常只需 0.2~0.5 ms。')
  if (rttMs > 100) warnings.push('RTT ' + rttMs + ' ms 偏高，握手 RTT 数直接决定首字节时间，跨洲部署建议就近接入。')

  const verdict =
    'TLS ' + input.version + '（' + describeResumption(input.resumption) + '）单次握手 ' + tlsRtts + ' 个 TLS RTT，含 TCP 共 ' + totalRtts +
    ' 个 RTT，在 ' + rttMs + ' ms 链路上首字节前耗时约 ' + handshakeLatencyMs + ' ms；每秒 ' + newConnectionsPerSec +
    ' 个新连接消耗约 ' + coresUsed.toFixed(2) + ' 核（占 ' + cores + ' 核的 ' + (cpuShare * 100).toFixed(1) + '%）。'

  return {
    tlsRtts,
    totalRtts,
    handshakeLatencyMs,
    cpuMsPerSec,
    coresUsed,
    cpuShare,
    savedRtts,
    extraLatencyWithoutResumption,
    verdict,
    warnings,
  }
}

export function describeResumption(resumption: Resumption): string {
  if (resumption === 'none') return '不复用'
  if (resumption === 'session') return 'Session ID 复用'
  if (resumption === 'ticket') return 'Session Ticket 复用'
  return '0-RTT PSK 恢复'
}

/** 扫描不同复用策略下的延迟对比 */
export function compareResumption(input: TlsInput): { label: string; rtts: number; latencyMs: number; supported: boolean }[] {
  const strategies: Resumption[] = ['none', 'session', 'ticket', 'zero-rtt']
  return strategies.map((strategy) => {
    const result = computeTlsCost({ ...input, resumption: strategy })
    return {
      label: describeResumption(strategy),
      rtts: result.tlsRtts,
      latencyMs: result.handshakeLatencyMs,
      supported: !(strategy === 'zero-rtt' && input.version !== '1.3'),
    }
  })
}
