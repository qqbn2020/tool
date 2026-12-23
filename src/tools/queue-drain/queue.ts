/**
 * 队列积压清空推算：净速率、清空时间、所需消费者数、积压曲线采样。
 */

export interface QueueOptions {
  /** 当前积压条数 */
  backlog: number
  /** 生产速率（条/秒） */
  produceRate: number
  /** 单个消费者的处理速率（条/秒） */
  consumeRatePerWorker: number
  workers: number
  /** 目标清空时间（分钟），0 表示不看目标 */
  targetMinutes: number
}

export interface QueueSample {
  minute: number
  backlog: number
}

export interface QueueResult {
  netRate: number
  secondsToDrain: number | null
  minutesToDrain: number | null
  workersToBreakEven: number
  workersForTarget: number | null
  samples: QueueSample[]
  verdict: '能清空' | '刚好持平' | '永远清不完'
  warnings: string[]
}

const round = (value: number, digits = 1): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

export function analyzeQueue(options: QueueOptions): QueueResult {
  const backlog = options.backlog
  const produce = options.produceRate
  const perWorker = options.consumeRatePerWorker
  const workers = options.workers

  if (!Number.isFinite(backlog) || backlog < 0) throw new Error('积压条数不能为负')
  if (!Number.isFinite(produce) || produce < 0) throw new Error('生产速率不能为负')
  if (!Number.isFinite(perWorker) || perWorker <= 0) throw new Error('单消费者处理速率必须大于 0')
  if (!Number.isFinite(workers) || workers <= 0) throw new Error('消费者数量必须大于 0')

  const capacity = perWorker * workers
  const netRate = capacity - produce
  const warnings: string[] = []

  let verdict: QueueResult['verdict']
  let secondsToDrain: number | null = null
  if (Math.abs(netRate) < 1e-9) {
    verdict = backlog === 0 ? '刚好持平' : '永远清不完'
    if (backlog > 0) warnings.push('消费能力刚好等于生产速率，积压数会一直停在 ' + backlog + ' 条')
    else verdict = '刚好持平'
  } else if (netRate < 0) {
    verdict = '永远清不完'
    warnings.push('消费能力（' + round(capacity, 2) + ' 条/秒）低于生产速率（' + produce + ' 条/秒），积压会持续增长')
  } else {
    verdict = '能清空'
    secondsToDrain = backlog / netRate
  }

  const workersToBreakEven = produce > 0 ? Math.ceil(produce / perWorker) : 0
  const workersForTarget =
    options.targetMinutes > 0
      ? Math.max(
          Math.ceil(produce / perWorker),
          Math.ceil((backlog + produce * options.targetMinutes * 60) / (perWorker * options.targetMinutes * 60)),
        )
      : null

  const samples: QueueSample[] = []
  if (secondsToDrain !== null && secondsToDrain <= 12 * 3600) {
    const step = Math.max(1, Math.round(secondsToDrain / 60 / 12))
    for (let minute = 0; minute <= Math.ceil(secondsToDrain / 60) && samples.length < 20; minute += step) {
      samples.push({ minute, backlog: Math.max(0, Math.round(backlog - netRate * minute * 60)) })
    }
    const last = samples[samples.length - 1]
    if (last && last.backlog > 0) samples.push({ minute: Math.ceil(secondsToDrain / 60), backlog: 0 })
  } else if (verdict === '永远清不完') {
    const step = 5
    for (let minute = 0; minute <= 30; minute += step) {
      samples.push({ minute, backlog: Math.round(backlog + (produce - capacity) * minute * 60) })
    }
  }

  if (workersForTarget !== null && workersForTarget > workers) {
    warnings.push('想在 ' + options.targetMinutes + ' 分钟内清空需要约 ' + workersForTarget + ' 个消费者，当前只有 ' + workers + ' 个')
  }
  if (workers > 0 && capacity > produce * 5) warnings.push('消费能力超过生产速率 5 倍，可能有空闲消费者在空转消耗资源')
  if (verdict === '能清空' && secondsToDrain !== null && secondsToDrain > 6 * 3600) {
    warnings.push('清空需要 ' + round(secondsToDrain / 3600, 1) + ' 小时，期间新任务延迟明显，建议临时扩容消费者')
  }
  if (produce === 0 && backlog === 0) warnings.push('积压和生产都为 0，队列当前是空的')

  return {
    netRate: round(netRate, 2),
    secondsToDrain: secondsToDrain === null ? null : Math.round(secondsToDrain),
    minutesToDrain: secondsToDrain === null ? null : round(secondsToDrain / 60, 1),
    workersToBreakEven,
    workersForTarget,
    samples,
    verdict,
    warnings: [...new Set(warnings)],
  }
}

export const formatDuration = (seconds: number | null): string => {
  if (seconds === null) return '不会清空'
  if (seconds < 60) return seconds + ' 秒'
  if (seconds < 3600) return round(seconds / 60, 1) + ' 分钟'
  if (seconds < 86400) return round(seconds / 3600, 2) + ' 小时'
  return round(seconds / 86400, 1) + ' 天'
}
