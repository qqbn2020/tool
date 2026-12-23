/**
 * ND 减光镜换算：加 N 档减光后，快门时间 = 基准快门 × 2^N。
 * 也支持反推：想在 T 秒曝光，需要多少档 / 哪块 ND。
 */

export interface NdFilter {
  label: string
  /** 密度倍数 */
  factor: number
}

export const ND_FILTERS: NdFilter[] = [
  { label: 'ND2（1 档）', factor: 2 },
  { label: 'ND4（2 档）', factor: 4 },
  { label: 'ND8（3 档）', factor: 8 },
  { label: 'ND16（4 档）', factor: 16 },
  { label: 'ND32（5 档）', factor: 32 },
  { label: 'ND64（6 档）', factor: 64 },
  { label: 'ND128（7 档）', factor: 128 },
  { label: 'ND256（8 档）', factor: 256 },
  { label: 'ND400（约 8.6 档）', factor: 400 },
  { label: 'ND512（9 档）', factor: 512 },
  { label: 'ND1000（10 档）', factor: 1000 },
  { label: 'ND2000（11 档）', factor: 2000 },
  { label: 'ND32000（15 档）', factor: 32000 },
]

export interface NdOptions {
  /** 基准快门（秒） */
  baseSeconds: number
  /** 叠加的滤镜倍数（多个相乘） */
  factors: number[]
  /** 目标曝光时间（秒），>0 时反推所需档数 */
  targetSeconds: number
}

export interface NdRow {
  label: string
  stops: number
  seconds: number
  pretty: string
}

export interface NdResult {
  stops: number
  seconds: number
  pretty: string
  requiredStops: number
  requiredFactor: number
  requiredLabel: string
  rows: NdRow[]
  warnings: string[]
}

/** 把秒数格式化成摄影师看得懂的形式 */
export function formatShutter(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—'
  if (seconds < 0.001) return Math.round(seconds * 1_000_000) + ' µs'
  if (seconds < 1) {
    const denominator = 1 / seconds
    const rounded = Math.round(denominator)
    // 只有接近相机标准档位（1/2、1/4、1/8…）才写成 1/x，否则直接给毫秒，避免「1/4 s」其实等于 256ms 的误读
    if (rounded >= 2 && Math.abs(denominator - rounded) / denominator < 0.01) return '1/' + rounded + ' s'
    return (seconds * 1000).toFixed(seconds < 0.01 ? 2 : 1) + ' ms'
  }
  if (seconds < 60) return seconds.toFixed(seconds < 10 ? 2 : 1) + ' s'
  if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60)
    const rest = Math.round(seconds - minutes * 60)
    return minutes + ' 分 ' + rest + ' 秒'
  }
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.round((seconds - hours * 3600) / 60)
  return hours + ' 时 ' + minutes + ' 分'
}

const round = (value: number, digits = 2): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

export function computeNd(options: NdOptions): NdResult {
  const { baseSeconds, factors, targetSeconds } = options

  if (!Number.isFinite(baseSeconds) || baseSeconds <= 0) throw new Error('基准快门必须大于 0')
  if (factors.some((item) => !Number.isFinite(item) || item < 1)) throw new Error('滤镜倍数必须 ≥ 1')

  const totalFactor = factors.reduce((product, item) => product * item, 1)
  const stops = Math.log2(totalFactor)
  const seconds = baseSeconds * totalFactor

  const requiredStops = targetSeconds > 0 ? Math.log2(targetSeconds / baseSeconds) : 0
  const requiredFactor = targetSeconds > 0 ? targetSeconds / baseSeconds : 1
  const closest = ND_FILTERS.reduce(
    (best, item) => (Math.abs(Math.log2(item.factor) - requiredStops) < Math.abs(Math.log2(best.factor) - requiredStops) ? item : best),
    ND_FILTERS[0] as NdFilter,
  )

  const rows: NdRow[] = ND_FILTERS.map((filter) => ({
    label: filter.label,
    stops: round(Math.log2(filter.factor), 2),
    seconds: baseSeconds * filter.factor,
    pretty: formatShutter(baseSeconds * filter.factor),
  }))

  const warnings: string[] = []
  if (seconds > 30) warnings.push('曝光超过 30 秒，需要用 B 门 + 快门线，并注意长时间噪点（开长曝光降噪会翻倍耗时）')
  if (seconds > 240) warnings.push('超过 4 分钟的曝光要检查电池与热噪点，夏天机身可能过热')
  if (factors.length > 1 && totalFactor > 2000) warnings.push('多片叠加到 ' + Math.round(totalFactor) + ' 倍，注意叠片暗角与偏色（尤其广角）')
  if (targetSeconds > 0 && Math.abs(requiredStops) < 0.15) warnings.push('目标时间与基准基本相同，不需要加 ND')
  if (targetSeconds > 0 && requiredStops < 0) warnings.push('目标比基准更快，加 ND 只会更慢；想缩短曝光请缩小光圈或降低 ISO')

  const requiredLabel =
    targetSeconds > 0
      ? requiredStops > 0
        ? '需要约 ' + round(requiredStops, 2) + ' 档（' + Math.round(requiredFactor) + ' 倍），最接近 ' + closest.label
        : '不需要 ND（目标比基准更快）'
      : '——'

  return {
    stops: round(stops, 2),
    seconds: round(seconds, 3),
    pretty: formatShutter(seconds),
    requiredStops: round(requiredStops, 2),
    requiredFactor: round(requiredFactor, 1),
    requiredLabel,
    rows,
    warnings: [...new Set(warnings)],
  }
}
