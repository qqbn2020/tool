import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'sql-format',
  name: 'SQL 格式化',
  category: '开发',
  description: '美化 SQL 语句：关键字大写、按子句换行、列自动缩进，也可压缩成单行',
  keywords: ['sql', '格式化', '美化', 'mysql', '查询', 'format'],
  icon: 'database',
  color: '#6366f1',
  order: 19,
}
