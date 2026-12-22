import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'cron-next',
  name: 'Cron 下次执行时间',
  category: '开发',
  description: '按 Cron 表达式列出未来 10 次触发时间，支持 5 段写法与常见别名，本地计算不上传',
  keywords: ['cron', 'crontab', '下次执行', '定时任务', '表达式'],
  icon: 'clock',
  color: '#06b6d4',
  order: 926,
}
