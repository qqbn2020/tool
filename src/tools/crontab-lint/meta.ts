import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'crontab-lint',
  name: 'crontab 文件体检',
  category: '时间',
  description: '整份 crontab 逐行检查：字段是否合法、同一时间点是否撞车、是否有重复任务，并统计每小时任务密度',
  keywords: ['crontab', 'cron', '定时任务', '体检', '冲突', '重复', '排查'],
  icon: 'calendar',
  color: '#c026d3',
  order: 1125,
}
