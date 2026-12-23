import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'sql-to-query',
  name: 'SQL 转 Laravel / Knex 查询',
  category: '开发',
  description: '把 SELECT（含 JOIN、WHERE、GROUP、ORDER、LIMIT）翻译成 Laravel Query Builder、Eloquent 或 Knex 链式调用',
  keywords: ['sql', 'laravel', 'eloquent', 'knex', 'query builder', '转换'],
  icon: 'code',
  color: '#ef4444',
  order: 1103,
}
