import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'mysql-connection-memory',
  name: 'MySQL 连接内存预算',
  category: '开发',
  description: '按 max_connections 与每连接 buffer 算出真实内存占用，别再开出 2000 连接炸掉内存',
  keywords: ['mysql', 'max_connections', '连接数', '内存', 'sort_buffer_size', 'join_buffer_size', 'too many connections', '连接池'],
  icon: 'database',
  color: '#0369a1',
  order: 1158,
}
