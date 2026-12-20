import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'csv-insert',
  name: 'CSV 转 SQL',
  category: '开发',
  description: '把 CSV 首行当列名，生成建表语句与批量 INSERT，自动推断 INT / DECIMAL / DATE / VARCHAR',
  keywords: ['csv', 'sql', 'insert', '建表', '导入数据库', 'mysql'],
  icon: 'database',
  color: '#0891b2',
  order: 156,
}
