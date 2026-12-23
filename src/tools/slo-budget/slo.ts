/**
 * SLO 错误预算计算：允许失败数、已用/剩余预算、燃烧速率与耗尽时间。
 */

export interface SloOptions {
  /** SLO 目标，百分数，如 99.9 */
  targetPercent: number
  /** 窗口天数 */
  windowDays: number
  /** 窗口内总请求数 */
  totalRequests: number
  /** 已消耗时间占窗口的百分比 0-100 */
  elapsedPercent: number
  /** 当前已失败请求数 */
  failedRequests: number
}

export interface SloResult {
  allowedFailures: number
  usedFailures: number
  remainingFailures: number
  usedPercent: number
  remainingPercent: number
  budgetState: '充裕' | '正常' | '偏紧' | '已耗尽'
  currentErrorRate: number
  currentAvailability: number
  /** 每 1% 时间窗口消耗的预算比例（相对时间进度） */
  burnRate: number
  /** 按当前速率还能撑多久（小时），Infinity 表示不会耗尽 */
  hoursToExhaust: number | null
  suggestions: string[]
  warnings: string[]
}

const round = (value: number, digits = 2): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

export function computeSlo(options: SloOptions): SloResult {
  const target = options.targetPercent
  const windowDays = options.windowDays
  const total = options.totalRequests
  const elapsed = options.elapsedPercent
  const failed = options.failedRequests

  if (!Number.isFinite(target) || target <= 0 || target >= 100) throw new Error('SLO 目标应在 0 与 100 之间（不含两端）')
  if (!Number.isFinite(windowDays) || windowDays <= 0) throw new Error('窗口天数必须大于 0')
  if (!Number.isFinite(total) || total <= 0) throw new Error('总请求数必须大于 0')
  if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed > 100) throw new Error('时间进度应在 0-100 之间')
  if (!Number.isFinite(failed) || failed < 0) throw new Error('失败请求数不能为负')
  if (failed > total) throw new Error('失败数不能超过总请求数')

  const allowedFailures = Math.round(total * (1 - target / 100))
  const remainingFailures = allowedFailures - failed
  const usedPercent = allowedFailures > 0 ? (failed / allowedFailures) * 100 : failed > 0 ? 100 : 0
  const remainingPercent = Math.max(0, 100 - usedPercent)
  const currentErrorRate = (failed / total) * 100
  const currentAvailability = 100 - currentErrorRate

  const budgetState: SloResult['budgetState'] =
    remainingFailures <= 0 ? '已耗尽' : usedPercent >= 80 ? '偏紧' : usedPercent >= 50 ? '正常' : '充裕'

  // 燃烧速率：预算消耗比例 / 时间消耗比例
  const timePercent = Math.max(elapsed, 1)
  const burnRate = allowedFailures > 0 ? usedPercent / timePercent : 0

  // 按当前失败速率估算耗尽时间
  let hoursToExhaust: number | null = null
  if (windowDays > 0 && elapsed > 0 && failed > 0) {
    const elapsedHours = (windowDays * 24 * elapsed) / 100
    const failPerHour = failed / elapsedHours
    if (failPerHour > 0 && remainingFailures > 0) {
      hoursToExhaust = round(remainingFailures / failPerHour, 1)
    } else if (remainingFailures <= 0) {
      hoursToExhaust = 0
    }
  }

  const suggestions: string[] = []
  const warnings: string[] = []

  if (budgetState === '已耗尽') {
    suggestions.push('错误预算已用完：按 SLO 实践应冻结功能发布，把精力转到稳定性修复')
  } else if (budgetState === '偏紧') {
    suggestions.push('预算已用掉 ' + round(usedPercent, 1) + '%，建议先排查当前最大的失败来源，暂停高风险变更')
  } else {
    suggestions.push('预算还剩 ' + round(remainingPercent, 1) + '%，可以正常迭代')
  }

  if (burnRate > 3) {
    warnings.push('燃烧速率 ' + round(burnRate, 2) + ' 倍于时间进度，按这个速度预算会提前烧完')
  } else if (burnRate > 1 && elapsed > 5) {
    warnings.push('燃烧速率略高于 1（' + round(burnRate, 2) + '），处于缓慢超前消耗状态')
  }

  if (currentAvailability < target) {
    warnings.push('当前可用性 ' + round(currentAvailability, 3) + '% 已低于目标 ' + target + '%')
  }
  if (elapsed < 30) warnings.push('时间进度只有 ' + elapsed + '%，早期数据波动大，预算结论仅供预警参考')
  if (target >= 99.99) warnings.push('99.99% 目标意味着每月只允许约 4 分钟不可用，请先确认依赖链（数据库、第三方）是否撑得住')

  if (hoursToExhaust !== null && hoursToExhaust > 0 && hoursToExhaust < 24) {
    warnings.push('按当前失败速率，预算将在 ' + hoursToExhaust + ' 小时内耗尽')
  }

  return {
    allowedFailures,
    usedFailures: Math.floor(failed),
    remainingFailures: Math.max(0, Math.round(remainingFailures)),
    usedPercent: round(usedPercent),
    remainingPercent: round(remainingPercent),
    budgetState,
    currentErrorRate: round(currentErrorRate, 3),
    currentAvailability: round(currentAvailability, 3),
    burnRate: round(burnRate, 2),
    hoursToExhaust,
    suggestions,
    warnings: [...new Set(warnings)],
  }
}

/** 反向：给定目标与窗口天数，算出常见目标下的允许停机时长 */
export function downtimeTable(targetPercent: number, windowDays: number): { label: string; minutes: number }[] {
  const totalMinutes = windowDays * 24 * 60
  const allowed = totalMinutes * (1 - targetPercent / 100)
  return [
    { label: '整个窗口（' + windowDays + ' 天）', minutes: round(allowed, 1) },
    { label: '折算每天', minutes: round(allowed / windowDays, 2) },
    { label: '折算每月（30 天）', minutes: round((allowed / windowDays) * 30, 1) },
    { label: '折算每周', minutes: round((allowed / windowDays) * 7, 2) },
  ]
}
