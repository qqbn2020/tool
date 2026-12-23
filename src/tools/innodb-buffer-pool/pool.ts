/**
 * InnoDB Buffer Pool 容量估算：
 * 均匀随机访问下命中率 ≈ 池子占比；有热点（Zipf）时按 sqrt 近似提升。
 * 结论用于选 innodb_buffer_pool_size，不是基准测试。
 */

export interface BufferPoolOptions {
  /** 业务数据总量（GB，含索引） */
  dataGb: number
  /** 当前 buffer pool 大小（GB） */
  poolGb: number
  /** 服务器物理内存（GB） */
  serverMemGb: number
  /** 逻辑读速率（次/秒） */
  readsPerSecond: number
  /** 写入速率（行/秒） */
  writesPerSecond: number
  /** 单次随机 IO 延迟（ms） */
  ioLatencyMs: number
  /** 磁盘可用 IOPS */
  diskMaxIops: number
}

export interface BufferPoolResult {
  uniformHitRate: number
  hotHitRate: number
  diskReadsPerSecond: number
  flushWritesPerSecond: number
  totalIops: number
  ioUtilization: number
  effectiveReadMs: number
  recommendedPoolGb: number
  recommendedHitRate: number
  ratio: number
  verdict: '池子充足' | '勉强够用' | '明显不足'
  ini: string
  warnings: string[]
}

const round = (value: number, digits = 1): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

/** 每个写入行带来的脏页刷盘次数（含二级索引与 undo） */
const FLUSH_PER_WRITE = 1.3

export function estimateBufferPool(options: BufferPoolOptions): BufferPoolResult {
  const { dataGb, poolGb, serverMemGb, readsPerSecond, writesPerSecond, ioLatencyMs, diskMaxIops } = options

  if (!Number.isFinite(dataGb) || dataGb <= 0) throw new Error('数据量必须大于 0')
  if (!Number.isFinite(poolGb) || poolGb <= 0) throw new Error('buffer pool 大小必须大于 0')
  if (!Number.isFinite(serverMemGb) || serverMemGb <= 0) throw new Error('物理内存必须大于 0')
  if (!Number.isFinite(readsPerSecond) || readsPerSecond < 0) throw new Error('读速率不能为负')
  if (!Number.isFinite(writesPerSecond) || writesPerSecond < 0) throw new Error('写速率不能为负')
  if (!Number.isFinite(ioLatencyMs) || ioLatencyMs <= 0) throw new Error('IO 延迟必须大于 0')
  if (!Number.isFinite(diskMaxIops) || diskMaxIops <= 0) throw new Error('磁盘 IOPS 必须大于 0')

  const ratio = round(dataGb / poolGb, 2)
  const coverage = Math.min(1, poolGb / dataGb)
  // 均匀随机访问：命中率 ≈ 池子覆盖比例
  const uniformHitRate = round(coverage * 100, 1)
  // 真实业务多有热点，命中率高于覆盖比例，用 sqrt 近似
  const hotHitRate = round(Math.min(1, Math.sqrt(coverage)) * 100, 1)

  const hitRate = Math.min(1, Math.sqrt(coverage))
  const diskReadsPerSecond = round(readsPerSecond * (1 - hitRate), 0)
  const flushWritesPerSecond = round(writesPerSecond * FLUSH_PER_WRITE, 0)
  const totalIops = diskReadsPerSecond + flushWritesPerSecond
  const ioUtilization = round((totalIops / diskMaxIops) * 100, 1)

  // 排队论直觉：利用率越高，实际延迟按 1/(1-u) 放大
  const utilization = Math.min(0.95, totalIops / diskMaxIops)
  const effectiveReadMs = round(ioLatencyMs / (1 - utilization), 2)

  // 建议：留 30% 给连接、临时表、OS 缓存
  const memoryCap = round(serverMemGb * 0.7, 0)
  const recommendedPoolGb = Math.max(0.5, Math.min(memoryCap, dataGb))
  const recommendedCoverage = Math.min(1, recommendedPoolGb / dataGb)
  const recommendedHitRate = round(Math.min(1, Math.sqrt(recommendedCoverage)) * 100, 1)

  const verdict: BufferPoolResult['verdict'] =
    poolGb >= dataGb * 0.9 ? '池子充足' : poolGb >= dataGb * 0.4 ? '勉强够用' : '明显不足'

  const warnings: string[] = []
  if (poolGb > serverMemGb * 0.8) warnings.push('buffer pool 已占物理内存 ' + round((poolGb / serverMemGb) * 100, 0) + '%，连接缓冲与临时表容易把机器压到 OOM')
  if (ioUtilization > 70) warnings.push('磁盘利用率 ' + ioUtilization + '%，IO 成为瓶颈，实际读延迟放大约 ' + round(1 / (1 - utilization), 1) + ' 倍')
  if (ratio > 5) warnings.push('数据量是池子的 ' + ratio + ' 倍，缓存只能覆盖一小部分热点；考虑冷热分离、归档历史表或分库分表')
  if (hotHitRate < 95) warnings.push('带热点假设下命中率也只有 ' + hotHitRate + '%，读多写多的场景会持续打盘')
  if (writesPerSecond > readsPerSecond) warnings.push('写入量大于读取量，瓶颈多半在刷脏与 redo，而不在 buffer pool')

  const ini = [
    '[mysqld]',
    'innodb_buffer_pool_size = ' + Math.round(recommendedPoolGb * 1024) + 'M',
    'innodb_buffer_pool_instances = ' + (recommendedPoolGb >= 8 ? 8 : recommendedPoolGb >= 4 ? 4 : 1),
    'innodb_buffer_pool_chunk_size = 128M',
    'innodb_io_capacity = ' + Math.min(2000, Math.max(200, Math.round(diskMaxIops * 0.8))),
    'innodb_io_capacity_max = ' + Math.min(4000, Math.max(400, Math.round(diskMaxIops * 1.6))),
    'innodb_flush_method = O_DIRECT',
    '',
    ';; 上线后核对命中率（应 > 99%）：',
    ';; SHOW GLOBAL STATUS LIKE \'Innodb_buffer_pool_read%\';',
    ';; 命中率 = 1 - Innodb_buffer_pool_reads / Innodb_buffer_pool_read_requests',
  ].join('\n')

  return {
    uniformHitRate,
    hotHitRate,
    diskReadsPerSecond,
    flushWritesPerSecond,
    totalIops,
    ioUtilization,
    effectiveReadMs,
    recommendedPoolGb,
    recommendedHitRate,
    ratio,
    verdict,
    ini,
    warnings: [...new Set(warnings)],
  }
}
