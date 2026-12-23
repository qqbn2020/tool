import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'ics-merge',
  name: 'ICS 日历合并去重',
  category: '时间',
  description: '把多份 .ics 日历合并成一份，按 UID 去重、按开始时间排序，可筛选日期范围并导出表格',
  keywords: ['ics', 'icalendar', '日历', '合并', '去重', '日程'],
  icon: 'calendar',
  color: '#0f766e',
  order: 1115,
}
