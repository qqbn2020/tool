import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'timezone-meeting',
  name: '跨时区会议时段',
  category: '时间',
  description: '给定时刻同时列出多个时区的当地时间，标出是否落在工作时间，找重叠时段一眼可见',
  keywords: ['时区', '会议', '跨时区', '协调', '工作时间'],
  icon: 'clock',
  color: '#0891b2',
  order: 203,
}
