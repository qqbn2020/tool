import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'interval-overlap',
  name: '时间段重叠检测',
  category: '时间',
  description: '多组起止时间两两比较，找出重叠区间与冲突时长。',
  keywords: ['时间段', '重叠', '冲突', '排班', '区间'],
  icon: 'calendar',
  color: '#0369a1',
  order: 561,
}