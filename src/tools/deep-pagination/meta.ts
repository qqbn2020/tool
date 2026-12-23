import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'deep-pagination',
  name: 'MySQL 深翻页改写',
  category: '开发',
  description: '算出 LIMIT OFFSET 实际要扫多少行，并生成游标分页与延迟关联的改写 SQL',
  keywords: ['mysql', '分页', 'offset', '深翻页', '游标', '延迟关联', '优化'],
  icon: 'table',
  color: '#1d4ed8',
  order: 1133,
}
