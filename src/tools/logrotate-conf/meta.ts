import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'logrotate-conf',
  name: 'logrotate 配置',
  category: '开发',
  description: '生成日志轮转配置，支持按天/周切割、压缩、保留份数与切割后重载服务',
  keywords: ['logrotate', '日志切割', 'nginx', '运维'],
  icon: 'file',
  color: '#92400e',
  order: 339,
}
