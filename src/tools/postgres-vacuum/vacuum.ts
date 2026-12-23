export interface VacuumInput {
  /** 表行数（活元组） */
  liveTuples: number
  /** 每日更新行数 */
  dailyUpdates: number
  /** 每日删除行数 */
  dailyDeletes: number
  /** autovacuum_vacuum_threshold（默认 50） */
  threshold: number
  /** autovacuum_vacuum_scale_factor（默认 0.2） */
  scaleFactor: number
  /** autovacuum_naptime（秒，默认 60） */
  naptimeSeconds: number
  /** 单次 vacuum 清理速度（行/秒），受 cost 参数限制 */
  vacuumRowsPerSec: number
  /** 表大小（GB） */
  tableGB: number
  /** fillfactor（默认 100，整行更新会写新页） */
  fillFactor: number
  /** 长事务最长持续（秒），会阻塞清理 */
  longestTxnSeconds: number
}

export interface VacuumResult {
  /** 触发清理的变更行数阈值 */
  triggerTuples: number
  /** 达到阈值所需时间（小时），Infinity 表示永远达不到 */
  triggerIntervalHours: number
  /** 两次清理之间的死元组峰值 */
  deadTuplePeak: number
  /** 死元组峰值占比（0-1） */
  deadRatio: number
  /** 单次清理耗时（秒） */
  vacuumSeconds: number
  /** 膨胀后表体积（GB） */
  bloatedGB: number
  /** 建议的 scale_factor */
  recommendedScaleFactor: number
  /** 建议的 threshold */
  recommendedThreshold: number
  /** 长事务是否会把死元组卡住 */
  blockedByLongTxn: boolean
  verdict: string
  warnings: string[]
}

const check = (value: number, min: number, max: number, name: string): number => {
  if (!Number.isFinite(value)) throw new Error(name + ' 必须是数字')
  if (value < min || value > max) throw new Error(name + ' 需在 ' + min + ' ~ ' + max + ' 之间')
  return value
}

export function planVacuum(input: VacuumInput): VacuumResult {
  const liveTuples = check(input.liveTuples, 1, 1e12, '表行数')
  const dailyUpdates = check(input.dailyUpdates, 0, 1e12, '每日更新')
  const dailyDeletes = check(input.dailyDeletes, 0, 1e12, '每日删除')
  const threshold = check(input.threshold, 0, 1e9, 'threshold')
  const scaleFactor = check(input.scaleFactor, 0, 1, 'scale_factor')
  const naptimeSeconds = check(input.naptimeSeconds, 1, 86400, 'naptime')
  const vacuumRowsPerSec = check(input.vacuumRowsPerSec, 1, 1e9, '真空清理速度')
  const tableGB = check(input.tableGB, 0.0001, 1024 * 1024, '表大小')
  const fillFactor = check(input.fillFactor, 10, 100, 'fillfactor')
  const longestTxnSeconds = check(input.longestTxnSeconds, 0, 86400 * 30, '长事务时长')

  const changesPerDay = dailyUpdates + dailyDeletes

  // autovacuum 触发条件：死元组 > threshold + scale_factor × 活元组
  const triggerTuples = threshold + scaleFactor * liveTuples
  const triggerIntervalHours = changesPerDay > 0 ? (triggerTuples / changesPerDay) * 24 : Infinity
  const deadTuplePeak = triggerTuples
  const deadRatio = deadTuplePeak / (liveTuples + deadTuplePeak)

  const vacuumSeconds = vacuumRowsPerSec > 0 ? (liveTuples + triggerTuples) / vacuumRowsPerSec : Infinity
  // 膨胀：死元组占用的页不会被立即归还操作系统，按死元组比例放大表体积
  const bloatedGB = tableGB * (1 + deadRatio * (fillFactor / 100))

  // 建议：让清理间隔落到 1 小时以内，且单次清理不超过 naptime 的 4 倍
  const hourlyChanges = changesPerDay / 24
  const targetTrigger = Math.max(1000, hourlyChanges)
  const recommendedScaleFactor = Math.min(0.2, Math.max(0.001, Math.round((targetTrigger / liveTuples) * 10000) / 10000))
  const recommendedThreshold = Math.max(50, Math.round(targetTrigger * 0.1))

  const blockedByLongTxn = longestTxnSeconds > triggerIntervalHours * 3600 && triggerIntervalHours !== Infinity

  const warnings: string[] = []
  if (triggerIntervalHours === Infinity) warnings.push('表几乎不更新，autovacuum 基本不会触发；但如果有大批量一次性 DELETE，请手动 VACUUM。')
  if (triggerIntervalHours > 24) warnings.push('清理要 ' + triggerIntervalHours.toFixed(1) + ' 小时才触发一次，死元组会堆到 ' + Math.round(deadTuplePeak).toLocaleString() + ' 行（占 ' + (deadRatio * 100).toFixed(0) + '%），表已明显膨胀。')
  if (deadRatio > 0.2) warnings.push('死元组占比 ' + (deadRatio * 100).toFixed(0) + '% 偏高：索引扫描要跳过大量死元组，查询会莫名变慢。')
  if (vacuumSeconds > 3600) warnings.push('单次清理预计 ' + (vacuumSeconds / 60).toFixed(0) + ' 分钟，容易与业务高峰重叠；建议提高 autovacuum_vacuum_cost_limit 或错峰。')
  if (blockedByLongTxn) warnings.push('存在长达 ' + longestTxnSeconds + ' 秒的事务，它会阻止清理回收这部分死元组（xmin 被卡住），务必排查长事务与未提交的只读事务。')
  if (vacuumSeconds > naptimeSeconds * 10) warnings.push('单次清理 ' + Math.round(vacuumSeconds) + ' 秒 ≈ ' + Math.round(vacuumSeconds / naptimeSeconds) + ' 个 naptime 周期，清理进程会长期占用 worker 名额，增大 autovacuum_max_workers 或降低 cost 限制。')
  if (fillFactor > 90 && dailyUpdates > liveTuples * 0.3) warnings.push('更新极其频繁且 fillfactor=100，HOT 更新无法在原页完成，会持续膨胀；建议把 fillfactor 调到 70~85。')
  if (scaleFactor >= 0.2) warnings.push('使用默认 scale_factor=0.2，大表几乎永远等不到触发（2000 万行要变更 400 万行）；大表建议改为 0.01~0.05。')

  const verdict =
    '触发阈值为 ' + Math.round(triggerTuples).toLocaleString() + ' 行死元组（threshold ' + threshold + ' + ' + scaleFactor + ' × 活元组），' +
    (triggerIntervalHours === Infinity ? '当前几乎不会触发' : '约每 ' + triggerIntervalHours.toFixed(1) + ' 小时触发一次') +
    '，届时死元组占 ' + (deadRatio * 100).toFixed(0) + '%，表体积膨胀到约 ' + bloatedGB.toFixed(2) + ' GB，单次清理约 ' +
    (vacuumSeconds / 60).toFixed(1) + ' 分钟；建议 scale_factor = ' + recommendedScaleFactor + '，threshold = ' + recommendedThreshold + '。'

  return {
    triggerTuples,
    triggerIntervalHours,
    deadTuplePeak,
    deadRatio,
    vacuumSeconds,
    bloatedGB,
    recommendedScaleFactor,
    recommendedThreshold,
    blockedByLongTxn,
    verdict,
    warnings,
  }
}
