export interface BackupInput {
  /** 数据库总大小（GB） */
  databaseGB: number
  /** 每日变更数据占比（0-1） */
  dailyChangeRatio: number
  /** 压缩比（原始 / 压缩后，如 4 表示压到 1/4） */
  compressionRatio: number
  /** 备份链路吞吐（MB/s） */
  throughputMBps: number
  /** 可用备份窗口（小时） */
  windowHours: number
  /** 全量备份保留份数 */
  fullRetention: number
  /** 增量保留天数 */
  incrementalRetentionDays: number
  /** 目标 RTO（分钟） */
  rtoMinutes: number
}

export interface BackupResult {
  /** 全备压缩后大小（GB） */
  fullSizeGB: number
  /** 全备耗时（小时） */
  fullHours: number
  /** 单个增量压缩后大小（GB） */
  incrementalSizeGB: number
  /** 单个增量耗时（小时） */
  incrementalHours: number
  /** 是否装得进窗口 */
  fullFits: boolean
  incrementalFits: boolean
  /** 窗口余量（小时，负数表示超时） */
  fullSlackHours: number
  /** 所需吞吐才能刚好在窗口内完成（MB/s） */
  requiredThroughputMBps: number
  /** 存储总量（GB） */
  storageGB: number
  /** 恢复全备 + 一条增量链的大致耗时（小时） */
  restoreHours: number
  /** 结论 */
  verdict: string
  warnings: string[]
}

const GB = 1024

const check = (value: number, min: number, max: number, name: string): number => {
  if (!Number.isFinite(value)) throw new Error(name + ' 必须是数字')
  if (value < min || value > max) throw new Error(name + ' 需在 ' + min + ' ~ ' + max + ' 之间')
  return value
}

export function planBackup(input: BackupInput): BackupResult {
  const databaseGB = check(input.databaseGB, 0.001, 1024 * 1024, '数据库大小')
  const dailyChangeRatio = check(input.dailyChangeRatio, 0.0001, 1, '日变更比例')
  const compressionRatio = check(input.compressionRatio, 1, 100, '压缩比')
  const throughputMBps = check(input.throughputMBps, 0.1, 100000, '吞吐')
  const windowHours = check(input.windowHours, 0.05, 168, '备份窗口')
  const fullRetention = check(input.fullRetention, 1, 365, '全备保留份数')
  const incrementalRetentionDays = check(input.incrementalRetentionDays, 0, 3650, '增量保留天数')
  const rtoMinutes = check(input.rtoMinutes, 1, 60 * 24 * 30, 'RTO')

  const fullSizeGB = databaseGB / compressionRatio
  const fullHours = (fullSizeGB * GB) / (throughputMBps * 3600)
  const incrementalSizeGB = fullSizeGB * dailyChangeRatio
  const incrementalHours = (incrementalSizeGB * GB) / (throughputMBps * 3600)

  const fullFits = fullHours <= windowHours
  const incrementalFits = incrementalHours <= windowHours
  const fullSlackHours = windowHours - fullHours
  const requiredThroughputMBps = windowHours > 0 ? (fullSizeGB * GB) / (windowHours * 3600) : Infinity

  const storageGB = fullSizeGB * fullRetention + incrementalSizeGB * incrementalRetentionDays

  // 恢复：全备 + 最近一次增量后再回放 binlog，按备份吞吐的 70% 估算
  const restoreBytesGB = fullSizeGB + incrementalSizeGB
  const restoreHours = (restoreBytesGB * GB) / (throughputMBps * 0.7 * 3600) + rtoMinutes / 60 / 2

  const warnings: string[] = []
  if (!fullFits) {
    warnings.push('全备需 ' + fullHours.toFixed(2) + ' 小时，超出窗口 ' + (fullHours - windowHours).toFixed(2) + ' 小时。要么提高吞吐到 ' + Math.ceil(requiredThroughputMBps) + ' MB/s，要么改增量/物理备份。')
  }
  if (!incrementalFits) warnings.push('单个增量已超出窗口，说明日变更量太大，检查是否每次全表扫描式导出。')
  if (fullSlackHours >= 0 && fullSlackHours < fullHours * 0.3) warnings.push('窗口余量不足 30%，一旦慢一点就会侵占业务时段，建议留 50% 以上。')
  if (compressionRatio > 20) warnings.push('压缩比 ' + compressionRatio + ' 过于乐观：文本型数据 zstd 一般 3~6 倍，已压缩过的二进制几乎压不动。')
  if (restoreHours * 60 > rtoMinutes) warnings.push('恢复预计 ' + Math.round(restoreHours * 60) + ' 分钟，超过 RTO ' + rtoMinutes + ' 分钟；备份没验证过恢复等于没有备份。')
  if (incrementalRetentionDays > 14) warnings.push('增量保留 ' + incrementalRetentionDays + ' 天会形成长链，恢复需回放多份增量，建议每周一次全备 + 每日增量 + binlog。')
  if (input.throughputMBps < 50 && input.databaseGB > 100) warnings.push('吞吐 ' + input.throughputMBps + ' MB/s 偏低，多为单线程 mysqldump 或磁盘顺序写瓶颈；xtrabackup 物理备份 + 并行压缩通常能提升 3~10 倍。')

  const verdict =
    '全备压缩后 ' + fullSizeGB.toFixed(1) + ' GB，按 ' + throughputMBps + ' MB/s 需 ' + fullHours.toFixed(2) + ' 小时（窗口 ' + windowHours + ' 小时，' +
    (fullFits ? '装得下，余量 ' + fullSlackHours.toFixed(2) + ' 小时' : '装不下，建议吞吐 ≥ ' + Math.ceil(requiredThroughputMBps) + ' MB/s') +
    '）；单个增量约 ' + incrementalSizeGB.toFixed(2) + ' GB / ' + (incrementalHours * 60).toFixed(0) + ' 分钟，存储合计约 ' + storageGB.toFixed(1) + ' GB。'

  return {
    fullSizeGB,
    fullHours,
    incrementalSizeGB,
    incrementalHours,
    fullFits,
    incrementalFits,
    fullSlackHours,
    requiredThroughputMBps,
    storageGB,
    restoreHours,
    verdict,
    warnings,
  }
}
