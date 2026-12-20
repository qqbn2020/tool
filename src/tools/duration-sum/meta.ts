import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'duration-sum',
  name: '多段时长求和',
  category: '时间',
  description: '把多行 1h20m / 45:30 形式的时长相加，换算成时分秒与小数小时',
  keywords: ['时长', '求和', '工时', '计时'],
  icon: 'clock',
  color: '#4338ca',
  order: 442,
}
