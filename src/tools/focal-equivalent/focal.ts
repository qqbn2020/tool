/**
 * 等效焦距与视场角：
 *   裁切系数 = 43.27（35mm 画幅对角线）/ 传感器对角线
 *   等效焦距 = 实际焦距 × 裁切系数
 *   视场角 = 2·atan(边长 / (2·焦距))
 */

export interface SensorPreset {
  key: string
  label: string
  width: number
  height: number
}

export const SENSORS: SensorPreset[] = [
  { key: 'ff', label: '全画幅 36×24', width: 36, height: 24 },
  { key: 'apsc15', label: 'APS-C 1.5×（索/尼/富）', width: 23.6, height: 15.7 },
  { key: 'apsc16', label: 'APS-C 1.6×（佳能）', width: 22.3, height: 14.9 },
  { key: 'm43', label: 'M4/3 17.3×13', width: 17.3, height: 13 },
  { key: 'one', label: '1 英寸 13.2×8.8', width: 13.2, height: 8.8 },
  { key: 'mf', label: '中画幅 44×33', width: 43.8, height: 32.9 },
  { key: 'phone', label: '手机 1/2.3"', width: 6.17, height: 4.55 },
]

/** 35mm 画幅对角线长度（mm） */
const FF_DIAGONAL = Math.sqrt(36 * 36 + 24 * 24)

export interface FocalOptions {
  focal: number
  sensor: string
  /** 拍摄距离（m），用于估算画面覆盖 */
  distance: number
}

export interface FocalResult {
  cropFactor: number
  equivalent: number
  fovHorizontal: number
  fovVertical: number
  fovDiagonal: number
  coverageWidth: number
  coverageHeight: number
  /** 要在该距离拍下 1 米宽物体所需焦距 */
  focalForOneMetre: number
  category: string
  warnings: string[]
}

const round = (value: number, digits = 1): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

const fovDegrees = (side: number, focal: number): number => (2 * Math.atan(side / (2 * focal)) * 180) / Math.PI

const categoryOf = (equivalent: number): string => {
  if (equivalent < 16) return '鱼眼 / 超广角'
  if (equivalent < 24) return '超广角'
  if (equivalent < 35) return '广角'
  if (equivalent < 60) return '标准'
  if (equivalent < 105) return '中焦 / 人像'
  if (equivalent < 200) return '长焦'
  return '超长焦'
}

export function computeFocal(options: FocalOptions): FocalResult {
  const sensor = SENSORS.find((item) => item.key === options.sensor) ?? (SENSORS[0] as SensorPreset)
  const { focal, distance } = options

  if (!Number.isFinite(focal) || focal <= 0) throw new Error('焦距必须大于 0')
  if (!Number.isFinite(distance) || distance <= 0) throw new Error('拍摄距离必须大于 0')

  const diagonal = Math.sqrt(sensor.width * sensor.width + sensor.height * sensor.height)
  const cropFactor = FF_DIAGONAL / diagonal
  const equivalent = focal * cropFactor

  const fovHorizontal = fovDegrees(sensor.width, focal)
  const fovVertical = fovDegrees(sensor.height, focal)
  const fovDiagonal = fovDegrees(diagonal, focal)

  const coverageWidth = 2 * distance * Math.tan((fovHorizontal * Math.PI) / 360)
  const coverageHeight = 2 * distance * Math.tan((fovVertical * Math.PI) / 360)
  // 该距离上覆盖 1m 宽需要的焦距
  const focalForOneMetre = sensor.width * distance / 1

  const warnings: string[] = []
  if (equivalent < 14) warnings.push('等效 ' + round(equivalent, 1) + 'mm 属于鱼眼/超广角，注意边缘畸变与滤镜暗角')
  if (equivalent > 400) warnings.push('等效 ' + Math.round(equivalent) + 'mm 已是超长焦，手持建议至少 1/' + Math.round(equivalent) + ' 秒快门或上架')
  if (focal > 0 && distance / (focal / 1000) < 10) warnings.push('拍摄距离相对焦距偏近，透视压缩明显，人像注意鼻子放大')

  return {
    cropFactor: round(cropFactor, 2),
    equivalent: round(equivalent, 1),
    fovHorizontal: round(fovHorizontal, 1),
    fovVertical: round(fovVertical, 1),
    fovDiagonal: round(fovDiagonal, 1),
    coverageWidth: round(coverageWidth, 2),
    coverageHeight: round(coverageHeight, 2),
    focalForOneMetre: round(focalForOneMetre, 1),
    category: categoryOf(equivalent),
    warnings: [...new Set(warnings)],
  }
}
