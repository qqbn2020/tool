/**
 * 景深计算（薄透镜近似）：
 *   H（超焦距）= f² / (N × c) + f
 *   近界 = s(H − f) / (H + s − 2f)
 *   远界 = s(H − f) / (H − s)     s ≥ H 时远界为无穷
 * 其中 f 为焦距(mm)、N 为光圈值、c 为容许弥散圆(mm)、s 为对焦距离(mm)。
 */

export interface FormatPreset {
  key: string
  label: string
  /** 容许弥散圆（mm） */
  coc: number
  /** 传感器尺寸（mm） */
  width: number
  height: number
}

export const FORMATS: FormatPreset[] = [
  { key: 'ff', label: '全画幅 36×24', coc: 0.029, width: 36, height: 24 },
  { key: 'apsc15', label: 'APS-C 1.5×（索/尼/富）', coc: 0.019, width: 23.6, height: 15.7 },
  { key: 'apsc16', label: 'APS-C 1.6×（佳能）', coc: 0.018, width: 22.3, height: 14.9 },
  { key: 'm43', label: 'M4/3 17.3×13', coc: 0.015, width: 17.3, height: 13 },
  { key: 'one', label: '1 英寸 13.2×8.8', coc: 0.011, width: 13.2, height: 8.8 },
  { key: 'mf', label: '中画幅 44×33', coc: 0.05, width: 43.8, height: 32.9 },
  { key: 'phone', label: '手机 1/2.3"', coc: 0.006, width: 6.17, height: 4.55 },
]

export interface DofOptions {
  format: string
  /** 焦距（mm） */
  focal: number
  /** 光圈值 f/N */
  aperture: number
  /** 对焦距离（m） */
  distance: number
}

export interface DofResult {
  near: number
  far: number
  farIsInfinity: boolean
  total: number
  frontDepth: number
  backDepth: number
  hyperfocal: number
  frontRatio: number
  backRatio: number
  formatLabel: string
  coc: number
  verdict: string
  warnings: string[]
}

const round = (value: number, digits = 3): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

/** 把米格式化成好读的形式 */
export function formatDistance(metres: number, infinite = false): string {
  if (infinite || !Number.isFinite(metres)) return '∞'
  if (metres >= 1000) return round(metres / 1000, 2) + ' km'
  if (metres >= 10) return round(metres, 1) + ' m'
  if (metres >= 1) return round(metres, 2) + ' m'
  return round(metres * 100, 1) + ' cm'
}

export function computeDof(options: DofOptions): DofResult {
  const preset = FORMATS.find((item) => item.key === options.format) ?? (FORMATS[0] as FormatPreset)
  const { focal, aperture, distance } = options

  if (!Number.isFinite(focal) || focal <= 0) throw new Error('焦距必须大于 0')
  if (!Number.isFinite(aperture) || aperture < 0.7) throw new Error('光圈值应在 0.7 以上')
  if (!Number.isFinite(distance) || distance <= 0) throw new Error('对焦距离必须大于 0')

  const f = focal
  const N = aperture
  const c = preset.coc
  const s = distance * 1000 // mm

  const H = (f * f) / (N * c) + f // mm
  const nearMm = (s * (H - f)) / (H + s - 2 * f)
  let farMm = Number.POSITIVE_INFINITY
  if (s < H) farMm = (s * (H - f)) / (H - s)

  const near = nearMm / 1000
  const far = farMm / 1000
  const farIsInfinity = !Number.isFinite(farMm)
  const total = farIsInfinity ? Number.POSITIVE_INFINITY : far - near
  const frontDepth = distance - near
  const backDepth = farIsInfinity ? Number.POSITIVE_INFINITY : far - distance

  const warnings: string[] = []
  if (s < H) warnings.push('对焦距离小于超焦距，远界有限；拍风光想让远景也实，把焦点放到超焦距上')
  if (f <= 0.05) warnings.push('对焦距离只有 ' + formatDistance(distance) + '，已进入微距区间，景深会非常浅，薄透镜公式误差也会变大')
  if (aperture > 16) warnings.push('f/' + aperture + ' 已开始受衍射影响，实务中一般不超过 f/11–f/16')
  if (distance < H && !farIsInfinity && total < 0.2) warnings.push('总景深仅 ' + formatDistance(total) + '，手持很难合焦，建议缩小光圈或上脚架')

  const frontRatio = total > 0 && Number.isFinite(total) ? round((frontDepth / total) * 100, 1) : 0
  const backRatio = total > 0 && Number.isFinite(total) ? round((backDepth / total) * 100, 1) : 100

  const verdict =
    farIsInfinity
      ? '对焦距离已达到或超过超焦距，' + formatDistance(near) + ' 到无穷远都在景深内'
      : '景深从 ' + formatDistance(near) + ' 到 ' + formatDistance(far) + '，共 ' + formatDistance(total)

  return {
    near: round(near, 3),
    far: farIsInfinity ? Number.POSITIVE_INFINITY : round(far, 3),
    farIsInfinity,
    total: Number.isFinite(total) ? round(total, 3) : Number.POSITIVE_INFINITY,
    frontDepth: round(frontDepth, 3),
    backDepth: Number.isFinite(backDepth) ? round(backDepth, 3) : Number.POSITIVE_INFINITY,
    hyperfocal: round(H / 1000, 3),
    frontRatio,
    backRatio,
    formatLabel: preset.label,
    coc: preset.coc,
    verdict,
    warnings: [...new Set(warnings)],
  }
}
