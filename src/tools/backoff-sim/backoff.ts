/**
 * 重试与退避模拟：给定初始延迟、倍数、上限、抖动方式，算出每次等待与累计耗时。
 * 抖动用固定种子的伪随机数，保证同样输入得到同样结果。
 */

export type Jitter = 'none' | 'full' | 'equal'

export interface BackoffOptions {
  baseDelayMs: number
  factor: number
  maxDelayMs: number
  maxRetries: number
  jitter: Jitter
  /** 单次请求平均耗时（含成功与失败的耗时），用于累计时间 */
  attemptCostMs: number
  /** 单次失败概率 0-100 */
  failRate: number
}

export interface BackoffRow {
  attempt: number
  waitMs: number
  cumulativeMs: number
  /** 截至这次尝试仍全部失败的概率 */
  failSoFar: number
}

export interface BackoffResult {
  rows: BackoffRow[]
  totalWaitMs: number
  totalMs: number
  worstTotalMs: number
  successByEnd: number
  warnings: string[]
}

/** mulberry32 固定种子 PRNG，保证结果稳定可复现 */
const createRandom = (seed: number): (() => number) => {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const round = (value: number): number => Math.round(value * 100) / 100

export function simulateBackoff(options: BackoffOptions): BackoffResult {
  const base = options.baseDelayMs
  const factor = options.factor
  const maxDelay = options.maxDelayMs
  const retries = Math.min(Math.max(Math.floor(options.maxRetries), 1), 30)
  const attemptCost = Math.max(options.attemptCostMs, 0)
  const failRate = Math.min(Math.max(options.failRate, 0), 100) / 100

  if (!Number.isFinite(base) || base < 0) throw new Error('初始延迟必须是不小于 0 的数字')
  if (!Number.isFinite(factor) || factor < 1) throw new Error('倍数必须不小于 1（小于 1 的退避会越重试越急）')
  if (!Number.isFinite(maxDelay) || maxDelay < base) throw new Error('延迟上限不能小于初始延迟')

  const random = createRandom(20260101)
  const rows: BackoffRow[] = []
  let cumulative = attemptCost
  let failSoFar = failRate
  let worstCumulative = attemptCost

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    const raw = Math.min(base * Math.pow(factor, attempt - 1), maxDelay)
    let wait = raw
    if (options.jitter === 'full') wait = random() * raw
    else if (options.jitter === 'equal') wait = raw / 2 + random() * (raw / 2)
    wait = Math.round(wait)
    cumulative += wait + attemptCost
    worstCumulative += raw + attemptCost
    failSoFar *= failRate
    rows.push({ attempt, waitMs: wait, cumulativeMs: cumulative, failSoFar: round(failSoFar * 100) })
  }

  const totalWaitMs = rows.reduce((sum, row) => sum + row.waitMs, 0)
  const warnings: string[] = []
  if (options.jitter === 'none' && retries > 1) {
    warnings.push('没有抖动时所有客户端会同时重试，容易形成「重试风暴」，建议用 full 或 equal 抖动')
  }
  if (totalWaitMs + retries * attemptCost > 30000) {
    warnings.push('累计等待超过 30 秒，注意调用方自己的超时设置，避免上游已放弃而这里还在重试')
  }
  if (failRate >= 0.5) warnings.push('单次失败率 ' + Math.round(failRate * 100) + '% 偏高，重试往往救不回来，先排查下游是否健康')
  if (maxDelay < base * Math.pow(factor, 3)) warnings.push('延迟上限偏低，退避很快就会封顶，实际间隔接近固定值')
  if (retries >= 10) warnings.push('重试 ' + retries + ' 次对同步接口通常过多，建议配合熔断与降级')

  const successByEnd = 1 - Math.pow(failRate, retries + 1)

  return {
    rows,
    totalWaitMs,
    totalMs: cumulative,
    worstTotalMs: Math.round(worstCumulative),
    successByEnd: round(successByEnd * 100),
    warnings: [...new Set(warnings)],
  }
}
