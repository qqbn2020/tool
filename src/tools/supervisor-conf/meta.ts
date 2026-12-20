import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'supervisor-conf',
  name: 'Supervisor 配置',
  category: '开发',
  description: '生成 supervisor 托管程序配置，含进程数、自动重启、日志切割与常用命令',
  keywords: ['supervisor', 'supervisord', '进程守护', 'linux'],
  icon: 'terminal',
  color: '#0d9488',
  order: 338,
}
