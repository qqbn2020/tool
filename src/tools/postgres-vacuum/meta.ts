import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'postgres-vacuum',
  name: 'PostgreSQL 清理阈值测算',
  category: '开发',
  description: '按更新删除量算出 autovacuum 何时触发、死元组峰值与表膨胀风险',
  keywords: ['postgresql', 'autovacuum', 'vacuum', '死元组', 'dead tuple', '膨胀', 'bloat', 'pg', 'fillfactor'],
  icon: 'database',
  color: '#1e40af',
  order: 1160,
}
