import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'sql-explain',
  name: 'SQL 执行计划解读',
  category: '开发',
  description: '粘贴 MySQL EXPLAIN（表格或 JSON）、PostgreSQL 树形计划、SQLite EXPLAIN，自动找出全表扫描、filesort、临时表、行数估算偏差',
  keywords: ['EXPLAIN', '执行计划', 'SQL 优化', 'MySQL', 'PostgreSQL', '索引', '慢查询'],
  icon: 'chart',
  color: '#c2410c',
  order: 1100,
}
