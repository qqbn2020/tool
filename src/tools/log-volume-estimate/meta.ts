import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'log-volume-estimate',
  name: '日志产量与磁盘估算',
  category: '开发',
  description: '按 QPS 和每请求日志行数算日增日志量、压缩后体积与保留期总占用，给出 logrotate 策略',
  keywords: ['日志', '磁盘', 'logrotate', '容量', '压缩', '保留天数'],
  icon: 'file',
  color: '#0f766e',
  order: 1144,
}
