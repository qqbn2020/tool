export interface SessionInput {
  /** 峰值同时在线用户数 */
  peakOnlineUsers: number
  /** 其中真正持有有效会话的比例（0-1） */
  sessionRatio: number
  /** 单个会话序列化后体积（字节） */
  bytesPerSession: number
  /** 会话 TTL（分钟） */
  ttlMinutes: number
  /** 有效会话的平均占活比例（0-1），用于推算总键数 */
  keepAliveRatio: number
  /** Redis 单键额外开销系数（dictEntry/jemalloc/过期字典），默认 1.6 */
  overheadFactor: number
  /** 单实例期望可用内存（GB） */
  instanceMemoryGB: number
  /** 单实例留给数据的比例（0-1），其余给 fork、碎片、其他业务 */
  dataShare: number
  /** 是否开启 AOF */
  aof: boolean
  /** 从库 / 副本数量 */
  replicas: number
}

export interface SessionResult {
  /** 峰值有效会话键数 */
  keys: number
  /** 序列化原始字节 */
  rawBytes: number
  /** 计入单键开销后的数据字节 */
  dataBytes: number
  /** 每实例可用于数据的字节 */
  perInstanceBytes: number
  /** 需要的实例数 */
  shards: number
  /** 建议的 maxmemory（GB，单实例） */
  maxmemoryGB: number
  /** 建议的 maxmemory-policy */
  policy: string
  /** AOF rewrite 期间额外内存（字节，按 COW 估算） */
  forkBytes: number
  /** 总内存（含副本）字节 */
  totalBytes: number
  /** 结论 */
  verdict: string
  warnings: string[]
}

const GB = 1024 ** 3

const check = (value: number, min: number, max: number, name: string): number => {
  if (!Number.isFinite(value)) throw new Error(name + ' 必须是数字')
  if (value < min || value > max) throw new Error(name + ' 需在 ' + min + ' ~ ' + max + ' 之间')
  return value
}

export function planSessionStore(input: SessionInput): SessionResult {
  const peakOnlineUsers = check(input.peakOnlineUsers, 1, 1e9, '峰值在线用户数')
  const sessionRatio = check(input.sessionRatio, 0.001, 1, '会话比例')
  const bytesPerSession = check(input.bytesPerSession, 16, 10 * 1024 * 1024, '单会话体积')
  const ttlMinutes = check(input.ttlMinutes, 1, 60 * 24 * 365, 'TTL')
  const keepAliveRatio = check(input.keepAliveRatio, 0.01, 1, '占活比例')
  const overheadFactor = check(input.overheadFactor, 1, 5, '开销系数')
  const instanceMemoryGB = check(input.instanceMemoryGB, 0.25, 2048, '单实例内存')
  const dataShare = check(input.dataShare, 0.05, 0.95, '数据占比')
  const replicas = check(input.replicas, 0, 20, '副本数')

  // 峰值同时持有会话的键数：在线用户 × 会话比例 ÷ 占活比例（未占活的键仍留在 Redis 里等过期）
  const keys = Math.ceil((peakOnlineUsers * sessionRatio) / keepAliveRatio)
  const rawBytes = keys * bytesPerSession
  const dataBytes = rawBytes * overheadFactor

  const perInstanceBytes = instanceMemoryGB * GB * dataShare
  const shards = Math.max(1, Math.ceil(dataBytes / perInstanceBytes))
  const perShardData = dataBytes / shards
  const maxmemoryGB = Math.ceil((perShardData / GB) * 100) / 100

  // fork 做 RDB / AOF rewrite 时最坏按写入比例 COW，这里给数据量的一半作保守估算
  const forkBytes = input.aof ? dataBytes * 0.5 : dataBytes * 0.3
  const totalBytes = (dataBytes + forkBytes) * (1 + replicas)

  const policy = ttlMinutes > 0 ? 'volatile-lru（只淘汰带 TTL 的会话键）' : 'noeviction'

  const warnings: string[] = []
  if (bytesPerSession > 64 * 1024) warnings.push('单会话 ' + (bytesPerSession / 1024).toFixed(0) + ' KB 偏大：会话里通常只该放 user_id、角色和少量标记，业务数据请放库或缓存。')
  if (ttlMinutes > 60 * 24 * 7) warnings.push('TTL ' + (ttlMinutes / 1440).toFixed(1) + ' 天偏长：会话键会持续堆积，短会话建议 30~120 分钟，配合滑动续期。')
  if (ttlMinutes < 5) warnings.push('TTL 小于 5 分钟，用户稍一停顿就会被踢出登录，建议至少 30 分钟并滑动续期。')
  if (maxmemoryGB > 16) warnings.push('单实例 maxmemory 建议不超过 16 GB（fork 与主从同步成本随内存线性上升），请增加分片数。')
  if (maxmemoryGB > instanceMemoryGB * 0.9) warnings.push('maxmemory 已逼近实例内存上限，fork 期间可能 OOM，请下调数据占比或扩容。')
  if (input.aof) warnings.push('开启 AOF 后每次 rewrite 都会 fork，COW 内存按数据量一半预留；会话存储更推荐只开 RDB。')
  if (replicas > 0) warnings.push('含 ' + replicas + ' 个副本，总内存按 (数据 + fork) × ' + (replicas + 1) + ' 计算，主从全量同步时带宽也要预留。')
  if (keys > 5e7) warnings.push('键数超过 5000 万，单实例 dict 与过期字典开销明显，务必分片。')

  const verdict =
    '峰值约 ' +
    keys.toLocaleString() +
    ' 个会话键，Redis 数据约 ' +
    formatBytes(dataBytes) +
    '；按单实例 ' +
    instanceMemoryGB +
    ' GB（数据占 ' +
    (dataShare * 100).toFixed(0) +
    '%）需 ' +
    shards +
    ' 个分片，每片 maxmemory 建议 ' +
    formatBytes(maxmemoryGB * GB) +
    '，策略 ' +
    policy +
    '；含 fork 与副本的总内存约 ' +
    formatBytes(totalBytes) +
    '。'

  return {
    keys,
    rawBytes,
    dataBytes,
    perInstanceBytes,
    shards,
    maxmemoryGB,
    policy,
    forkBytes,
    totalBytes,
    verdict,
    warnings,
  }
}

export const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024) return bytes.toFixed(0) + ' B'
  if (bytes < 1024 ** 2) return (bytes / 1024).toFixed(1) + ' KB'
  if (bytes < GB) return (bytes / 1024 ** 2).toFixed(2) + ' MB'
  return (bytes / GB).toFixed(2) + ' GB'
}
