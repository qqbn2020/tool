import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'cron',
  name: 'Cron 表达式解析',
  category: '时间',
  description: '解析 5/6 位 Cron 表达式，逐字段说明含义并计算接下来的执行时间',
  keywords: ['cron', 'crontab', '定时任务', '表达式', '计划任务', 'schedule', 'laravel'],
  icon: 'clock',
  color: '#f59e0b',
  order: 29,
}
