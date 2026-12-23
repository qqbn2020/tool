/**
 * 限流算法模拟：令牌桶 / 漏桶 / 固定窗口 / 滑动窗口，逐秒推演放行与拒绝，
 * 同时给出 Nginx limit_req 的等参配置。
 */

export type Algorithm = 'token' | 'leaky' | 'fixed' | 'sliding'
export type Pattern = 'steady' | 'burst' | 'spiky'

export interface RateOptions {
  algorithm: Algorithm
  /** 每秒允许的请求数 */
  rate: number
  /** 桶容量 / 突发额度 */
  burst: number
  /** 压测流量模式 */
  pattern: Pattern
  /** 模拟秒数 */
  durationSeconds: number
}

export interface SecondSample {
  second: number
  arrived: number
  admitted: number
  rejected: number
}

export interface RateResult {
  samples: SecondSample[]
  totalArrived: number
  totalAdmitted: number
  totalRejected: number
  rejectRate: number
  peakRejectedSecond: number
  nginx: string
  explanation: string[]
  warnings: string[]
}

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

const arrivals = (pattern: Pattern, rate: number, second: number, random: () => number): number => {
  if (pattern === 'steady') return rate
  if (pattern === 'burst') return second === 0 ? rate * 10 : rate
  // spiky：随机在 0.2–4 倍之间抖动
  if (second === 0) return rate * 5
  const factor = 0.2 + random() * 3.8
  return Math.max(0, Math.round(rate * factor))
}

export function simulateRateLimit(options: RateOptions): RateResult {
  const rate = options.rate
  const burst = Math.max(1, Math.floor(options.burst))
  const duration = Math.min(Math.max(Math.floor(options.durationSeconds), 1), 3600)

  if (!Number.isFinite(rate) || rate <= 0) throw new Error('限流速率必须大于 0')
  if (!Number.isFinite(options.burst) || options.burst < 1) throw new Error('桶容量必须至少为 1')

  const random = createRandom(424242)
  const samples: SecondSample[] = []

  // 用 100ms 步长推演，避免按整秒结算造成「持续 100/s 却只放行 50/s」的假象
  const STEPS = 10
  const stepRate = rate / STEPS

  let tokens = burst
  let queue = 0
  let windowCount = 0
  let slidingCount = 0

  for (let second = 0; second < duration; second += 1) {
    const arrived = Math.round(arrivals(options.pattern, rate, second, random))
    const perStep = arrived / STEPS
    let admittedFloat = 0

    if (options.algorithm === 'fixed') windowCount = 0

    for (let step = 0; step < STEPS; step += 1) {
      let admitted = 0
      if (options.algorithm === 'token') {
        tokens = Math.min(burst, tokens + stepRate)
        admitted = Math.min(perStep, tokens)
        tokens -= admitted
      } else if (options.algorithm === 'leaky') {
        queue = Math.max(0, queue - stepRate)
        const room = Math.max(0, burst - queue)
        admitted = Math.min(perStep, room)
        queue += admitted
      } else if (options.algorithm === 'fixed') {
        admitted = Math.min(perStep, Math.max(0, rate - windowCount))
        windowCount += admitted
      } else {
        // 滑动窗口：窗口长度 1 秒，上限 rate + burst
        admitted = Math.min(perStep, Math.max(0, rate + burst - slidingCount))
        slidingCount += admitted
      }
      admittedFloat += admitted
    }

    if (options.algorithm === 'sliding') {
      // 1 秒前的记录移出窗口
      slidingCount = Math.max(0, slidingCount - rate)
    }

    const admittedInt = Math.min(arrived, Math.round(admittedFloat))
    samples.push({ second, arrived, admitted: admittedInt, rejected: arrived - admittedInt })
  }

  const totalArrived = samples.reduce((sum, item) => sum + item.arrived, 0)
  const totalAdmitted = samples.reduce((sum, item) => sum + item.admitted, 0)
  const totalRejected = totalArrived - totalAdmitted
  const peakRejectedSecond = samples.reduce((best, item) => (item.rejected > best.rejected ? item : best), samples[0] as SecondSample).second

  const nginxRate = rate >= 100 ? '  r/s' : ''
  const nginx = [
    '# 定义限流区：key 用客户端 IP，10m 约可存 16 万个 IP',
    'limit_req_zone $binary_remote_addr zone=api_limit:10m rate=' + rate + nginxRate + ';',
    '',
    'server {',
    '    location /api/ {',
    '        limit_req zone=api_limit burst=' + burst + ' nodelay;',
    '        limit_req_status 429;',
    '        limit_req_log_level warn;',
    '        proxy_pass http://backend;',
    '    }',
    '}',
  ].join('\n')

  const explanation = [
    'Nginx 的 rate 是「每秒补充多少令牌」，也就是稳态放行速率；burst 是允许的突发积压量。',
    '不加 nodelay 时，超出部分会排队（最多 burst 个），加 nodelay 则突发直接放行、不排队，超过 burst 立刻 429。',
    '本次模拟：' + totalArrived + ' 个请求，放行 ' + totalAdmitted + '，拒绝 ' + totalRejected + '（拒绝率 ' + (totalArrived ? Math.round((totalRejected / totalArrived) * 1000) / 10 : 0) + '%）。',
  ]

  const warnings: string[] = []
  if (totalRejected / Math.max(totalArrived, 1) > 0.3) warnings.push('拒绝率超过 30%，限流阈值可能偏低，或者来的流量本身超标——先确认业务峰值再调 rate')
  if (burst >= rate * 10) warnings.push('burst 是 rate 的 ' + Math.round(burst / rate) + ' 倍，突发额度太大，起不到削峰作用')
  if (burst <= 1) warnings.push('burst 只有 1，正常网络抖动就会被限流，建议至少留 3–5 倍的余量')
  if (options.algorithm === 'fixed') warnings.push('固定窗口在窗口边界可能出现 2 倍瞬时流量（前 1 秒末尾 + 后 1 秒开头）')
  if (options.algorithm === 'sliding') warnings.push('滑动窗口要记录每次请求的时间戳，内存随流量线性增长；高 QPS 下建议改用令牌桶')
  if (rate > 10000) warnings.push('单机 rate 超过 1 万/秒时 Nginx 共享内存锁会成为瓶颈，考虑在网关或应用层做')

  return {
    samples,
    totalArrived,
    totalAdmitted,
    totalRejected,
    rejectRate: Math.round((totalRejected / Math.max(totalArrived, 1)) * 1000) / 10,
    peakRejectedSecond,
    nginx,
    explanation,
    warnings: [...new Set(warnings)],
  }
}
