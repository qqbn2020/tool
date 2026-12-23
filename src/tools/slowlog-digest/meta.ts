import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'slowlog-digest',
  name: '慢查询日志聚合',
  category: '开发',
  description: '把 MySQL 慢日志按 SQL 指纹归并，算总耗时占比、最慢一次、扫描行数，找出最该优化的几条',
  keywords: ['慢查询', 'slowlog', 'mysql', 'pt-query-digest', '性能', 'sql', '优化'],
  icon: 'chart',
  color: '#9333ea',
  order: 1122,
}
