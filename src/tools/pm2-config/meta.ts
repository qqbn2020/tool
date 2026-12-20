import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'pm2-config',
  name: 'PM2 配置生成',
  category: '开发',
  description: '生成 ecosystem.config.cjs，含 cluster 实例数、内存重启、日志路径与多环境变量',
  keywords: ['pm2', 'ecosystem', 'node', '进程管理', '部署'],
  icon: 'layers',
  color: '#7c3aed',
  order: 337,
}
