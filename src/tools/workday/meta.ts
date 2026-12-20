import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'workday',
  name: '工作日与周数',
  category: '时间',
  description: '算两个日期之间的工作日与周末天数，可加自定义休假日，并给出 ISO 周数与年内进度',
  keywords: ['工作日', '周数', 'iso 周', '第几周', '剩余天数', 'workday'],
  icon: 'calendar',
  color: '#b45309',
  order: 91,
}
