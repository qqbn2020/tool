import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'systemd-timer',
  name: 'Cron 转 systemd Timer',
  category: '开发',
  description: '把 crontab 表达式换成 systemd timer + service 单元，含 OnCalendar 写法对照与启用命令',
  keywords: ['systemd', 'timer', 'cron', 'oncalendar', '定时任务'],
  icon: 'clock',
  color: '#0e7490',
  order: 247,
}
