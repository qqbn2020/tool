import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'work-hours',
  name: '工时与加班计算',
  category: '时间',
  description: '按上下班时间扣除午休算出当日工时，超额部分按时段倍率算加班费',
  keywords: ['工时', '加班', '考勤', '工资'],
  icon: 'clock',
  color: '#4338ca',
  order: 427,
}
