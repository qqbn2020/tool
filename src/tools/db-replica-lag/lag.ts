export interface LagInput {
  /** 主库写入 TPS（事务/秒） */
  writeTps: number
  /** 每个事务平均 binlog 体积（KB） */
  binlogKbPerTxn: number
  /** 从库单线程回放事务速度（事务/秒） */
  replayTpsPerThread: number
  /** parallel_workers（MySQL 8 建议 = CPU 核数） */
  parallelWorkers: number
  /** 复制网络带宽（Mbps） */
  networkMbps: number
  /** 突发写入持续秒数（如秒杀） */
  burstSeconds: number
  /** 突发期间写入放大倍数 */
  burstMultiplier: number
  /** 允许的最大延迟（秒），超过则读从库会读到旧数据 */
  allowedLagSeconds: number
}

export interface LagResult {
  /** binlog 生成速率（MB/s） */
  binlogMBps: number
  /** 从库总回放能力（事务/秒） */
  replayCapacity: number
  /** 稳态延迟（秒），0 表示追得上 */
  steadyLagSeconds: number
  /** 突发后产生的积压事务数 */
  burstBacklog: number
  /** 追平积压所需时间（秒），Infinity 表示永远追不上 */
  catchUpSeconds: number
  /** 是否持续落后（回放能力 < 写入） */
  fallingBehind: boolean
  /** 网络是否够用 */
  networkOk: boolean
  /** 达标所需并行 worker 数 */
  requiredWorkers: number
  verdict: string
  warnings: string[]
}

const check = (value: number, min: number, max: number, name: string): number => {
  if (!Number.isFinite(value)) throw new Error(name + ' 必须是数字')
  if (value < min || value > max) throw new Error(name + ' 需在 ' + min + ' ~ ' + max + ' 之间')
  return value
}

export function planReplicaLag(input: LagInput): LagResult {
  const writeTps = check(input.writeTps, 0.01, 1e7, '写入 TPS')
  const binlogKbPerTxn = check(input.binlogKbPerTxn, 0.1, 1024 * 1024, '单事务 binlog 体积')
  const replayTpsPerThread = check(input.replayTpsPerThread, 0.01, 1e6, '单线程回放速度')
  const parallelWorkers = check(input.parallelWorkers, 1, 256, '并行 worker 数')
  const networkMbps = check(input.networkMbps, 0.1, 100000, '网络带宽')
  const burstSeconds = check(input.burstSeconds, 0, 86400, '突发时长')
  const burstMultiplier = check(input.burstMultiplier, 1, 100, '突发倍数')
  const allowedLagSeconds = check(input.allowedLagSeconds, 0, 86400, '允许延迟')

  const binlogMBps = (writeTps * binlogKbPerTxn) / 1024
  const replayCapacity = replayTpsPerThread * parallelWorkers

  // 稳态：回放能力不足时，延迟随时间线性增长，用「每秒落后量」折算成相对于告警阈值的秒数
  const fallingBehind = replayCapacity < writeTps
  const steadyLagSeconds = fallingBehind ? Infinity : 0

  // 突发期间的积压 = 突发写入总量 − 同期能回放掉的部分
  const burstTotal = writeTps * burstMultiplier * burstSeconds
  const burstReplayed = replayCapacity * burstSeconds
  const burstBacklog = Math.max(0, burstTotal - burstReplayed)

  // 突发结束后用剩余能力追平
  const spareCapacity = replayCapacity - writeTps
  const catchUpSeconds = burstBacklog === 0 ? 0 : spareCapacity > 0 ? burstBacklog / spareCapacity : Infinity

  const networkMBps = (networkMbps * 1e6) / 8 / 1024 / 1024
  const networkOk = networkMBps >= binlogMBps * 1.2

  const requiredWorkers = Math.max(1, Math.ceil((writeTps * burstMultiplier) / replayTpsPerThread))

  const warnings: string[] = []
  if (fallingBehind) {
    warnings.push('从库回放能力 ' + replayCapacity.toFixed(0) + ' 事务/秒 < 主库写入 ' + writeTps + ' 事务/秒，延迟会无界增长，读写分离下会读到越来越旧的数据。')
  }
  if (!networkOk) warnings.push('复制带宽 ' + networkMbps + ' Mbps 只够 ' + networkMBps.toFixed(2) + ' MB/s，而 binlog 生成 ' + binlogMBps.toFixed(2) + ' MB/s，网络本身就是瓶颈。')
  if (catchUpSeconds > allowedLagSeconds && Number.isFinite(catchUpSeconds)) {
    warnings.push('突发后需 ' + catchUpSeconds.toFixed(0) + ' 秒才追平，超过允许延迟 ' + allowedLagSeconds + ' 秒；需要更多并行 worker 或削峰。')
  }
  if (!Number.isFinite(catchUpSeconds)) warnings.push('突发积压永远追不平，必须提升回放并行度或降低写入峰值。')
  if (burstMultiplier > 3) warnings.push('突发倍率 ' + burstMultiplier + ' 倍，binlog 会瞬间打满网络；建议秒杀类写入先落队列削峰再入库。')
  if (binlogKbPerTxn > 512) warnings.push('单事务 binlog ' + binlogKbPerTxn + ' KB 偏大，多是大批量 UPDATE/DELETE 或 JSON 字段整行重写；大事务还会让从库长时间单线程阻塞。')
  if (parallelWorkers < 4) warnings.push('parallel_workers 小于 4，MySQL 8 的 LOGICAL_CLOCK 并行复制基本发挥不出来，建议设为 CPU 核数。')

  const verdict =
    '主库 binlog 生成 ' + binlogMBps.toFixed(2) + ' MB/s，从库回放能力 ' + replayCapacity.toFixed(0) + ' 事务/秒（' + parallelWorkers + ' worker × ' +
    replayTpsPerThread + '）；' +
    (fallingBehind ? '稳态就会持续落后，' : '稳态可追平，') +
    '突发 ' + burstSeconds + ' 秒 × ' + burstMultiplier + ' 倍后积压 ' + Math.round(burstBacklog).toLocaleString() + ' 个事务，需 ' +
    (Number.isFinite(catchUpSeconds) ? catchUpSeconds.toFixed(0) + ' 秒追平' : '无限时间（追不平）') +
    '；达到突发写入不掉队需 ' + requiredWorkers + ' 个并行 worker。'

  return {
    binlogMBps,
    replayCapacity,
    steadyLagSeconds,
    burstBacklog,
    catchUpSeconds,
    fallingBehind,
    networkOk,
    requiredWorkers,
    verdict,
    warnings,
  }
}
