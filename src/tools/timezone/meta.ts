import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'timezone',
  name: '时区转换',
  category: '时间',
  description: '输入一个时区的当地时间，同时换算全球主要城市的当地时间与 UTC 偏移',
  keywords: ['时区', 'timezone', 'utc', 'gmt', '换算', '会议', '时间'],
  icon: 'clock',
  color: '#f59e0b',
  order: 45,
}
