import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'iso-duration',
  name: 'ISO 8601 时长转换',
  category: '时间',
  description: 'P1Y2M3DT4H5M6S 与秒数互相转换，支持周 P2W 与中文可读写法',
  keywords: ['iso 8601', '时长', 'duration', 'PT1H30M', '周期'],
  icon: 'clock',
  color: '#0369a1',
  order: 345,
}
