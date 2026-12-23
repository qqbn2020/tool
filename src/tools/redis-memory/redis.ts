/**
 * Redis 内存估算：按 key 数量、key/value 长度、字段数量估算占用。
 * 系数来自 Redis 内部结构（dictEntry、sdshdr、jemalloc 分桶）的经验值，属估算而非精确值。
 */

export interface RedisOptions {
  keys: number
  /** key 平均长度（字节） */
  keyBytes: number
  /** value 平均长度（字节） */
  valueBytes: number
  /** 0 表示 string 类型，>0 表示 hash 的字段数 */
  hashFields: number
  /** 过期时间（天），0 表示不过期 */
  ttlDays: number
  /** 写入速率（每秒 key 数），用于估算淘汰与过期压力 */
  writePerSecond: number
  /** 可用内存（GB），用于判断是否够用 */
  availableGb: number
}

export interface SizeBreakdown {
  label: string
  mb: number
  note: string
}

export interface RedisResult {
  totalMb: number
  perKeyBytes: number
  breakdown: SizeBreakdown[]
  maxmemoryMb: number
  usableGb: number
  fits: boolean
  expirePressurePerSecond: number
  suggestions: string[]
  warnings: string[]
}

const MB = 1024 * 1024

const round = (value: number, digits = 2): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

/** 根据长度给出 sds 头 + jemalloc 对齐后的实际占用 */
const sdsBytes = (length: number): number => {
  const header = length < 32 ? 1 : length < 256 ? 3 : length < 65536 ? 5 : 9
  const raw = header + length + 1
  // jemalloc 按 8 字节对齐
  return Math.ceil(raw / 8) * 8
}

export function estimateRedis(options: RedisOptions): RedisResult {
  const keys = options.keys
  const keyBytes = options.keyBytes
  const valueBytes = options.valueBytes
  const hashFields = Math.floor(options.hashFields)
  const availableGb = options.availableGb

  if (!Number.isFinite(keys) || keys <= 0) throw new Error('key 数量必须大于 0')
  if (!Number.isFinite(keyBytes) || keyBytes <= 0) throw new Error('key 平均长度必须大于 0')
  if (!Number.isFinite(valueBytes) || valueBytes < 0) throw new Error('value 平均长度不能为负')
  if (!Number.isFinite(hashFields) || hashFields < 0) throw new Error('hash 字段数不能为负')
  if (!Number.isFinite(availableGb) || availableGb <= 0) throw new Error('可用内存必须大于 0')

  // 每个 key 的固定开销：robj + dictEntry + 过期字典（有 TTL 时）
  const hasTtl = options.ttlDays > 0
  const dictEntry = 24 + 8 * 3 // dictEntry 结构 + 两个指针 + 对齐
  const robj = 16
  const expireEntry = hasTtl ? 32 : 0
  const keyOverhead = dictEntry + robj + expireEntry + sdsBytes(keyBytes)

  let valueOverhead: number
  let valueNote: string
  if (hashFields === 0) {
    valueOverhead = sdsBytes(valueBytes)
    valueNote = 'string：sds 头 + 内容，按 8 字节对齐'
  } else if (hashFields <= 128 && valueBytes <= 64) {
    // listpack 编码：字段与值连续存放，额外开销很小
    valueOverhead = Math.ceil(((valueBytes + 2) * hashFields) / 8) * 8 + 16
    valueNote = 'hash（listpack）：字段少且值短，内存很省'
  } else {
    valueOverhead = hashFields * (dictEntry + sdsBytes(valueBytes) + 32)
    valueNote = 'hash（hashtable）：字段多，每个字段都有独立 dictEntry 开销'
  }

  const perKeyBytes = keyOverhead + valueOverhead
  const rawMb = (perKeyBytes * keys) / MB
  // jemalloc 碎片与副本：经验系数
  const fragmentation = rawMb * 0.15
  const replBacklog = 8 // 假定单实例，复制积压缓冲区按 8MB 记
  const totalMb = rawMb + fragmentation + replBacklog

  const breakdown: SizeBreakdown[] = [
    { label: 'key 本身（含 dictEntry、过期字典）', mb: round((keyOverhead * keys) / MB), note: hasTtl ? '设置了 TTL，每个 key 多一份过期字典项' : '无 TTL，省掉过期字典' },
    { label: 'value 数据', mb: round((valueOverhead * keys) / MB), note: valueNote },
    { label: '内存碎片与对齐（约 15%）', mb: round(fragmentation), note: 'jemalloc 分桶 + 碎片，实际占用通常比理论值高 10%–30%' },
    { label: '基线开销', mb: replBacklog, note: '复制积压缓冲区、客户端缓冲区等固定占用（估算）' },
  ]

  const maxmemoryMb = Math.floor(totalMb * 1.25)
  const usableGb = availableGb * 0.75
  const fits = maxmemoryMb / 1024 <= usableGb
  const expirePressurePerSecond = hasTtl ? Math.round(keys / (options.ttlDays * 86400)) : 0

  const suggestions: string[] = []
  if (fits) suggestions.push('按 1.25 倍余量算 maxmemory ≈ ' + maxmemoryMb + ' MB，' + availableGb + ' GB 内存够用')
  else suggestions.push('估算需要 ' + maxmemoryMb + ' MB，超过可用内存的 75% 安全线，建议拆分实例或压缩 value')

  if (!hasTtl) suggestions.push('没有 TTL 的 key 会永久占内存，缓存类数据建议都设过期时间')
  else suggestions.push('过期压力约 ' + expirePressurePerSecond + ' 个 key/秒，Redis 用惰性 + 定期抽样删除，压力大时可调 hz')

  if (hashFields > 0 && hashFields <= 128 && valueBytes <= 64) {
    suggestions.push('用小 hash 聚合多个字段比存多个 string 更省内存（少一次 dictEntry 开销）')
  }
  if (hashFields > 128) suggestions.push('hash 字段超过 128 会从 listpack 转成 hashtable，内存会陡增，考虑按业务拆分')

  const warnings: string[] = []
  if (totalMb > 6 * 1024) warnings.push('单实例超过 6GB 后 fork / 主从全量同步的停顿会明显变长，考虑分片')
  if (options.writePerSecond > 50000) warnings.push('写入 ' + options.writePerSecond + ' 条/秒时，AOF everysec 的 fsync 与重写会成为瓶颈')
  if (hasTtl && options.ttlDays < 1) warnings.push('TTL 小于 1 天时 key 处于高频生灭状态，过期删除会占用可观 CPU')
  if (valueBytes > 100 * 1024) warnings.push('单个 value 超过 100KB 已属大 key，GET/DEL 会阻塞主线程，考虑拆分或用其它存储')

  return {
    totalMb: round(totalMb),
    perKeyBytes: Math.round(perKeyBytes),
    breakdown,
    maxmemoryMb,
    usableGb: round(usableGb),
    fits,
    expirePressurePerSecond,
    suggestions,
    warnings: [...new Set(warnings)],
  }
}
