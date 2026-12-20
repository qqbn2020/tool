import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'sql-values',
  name: '值列表转 SQL',
  category: '开发',
  description: '一列值（每行一个）转成 SQL IN 列表、INSERT VALUES 或参数化占位符，自动判定数字与字符串',
  keywords: ['sql', 'in 列表', 'insert values', '批量数据', '占位符'],
  icon: 'database',
  color: '#0891b2',
  order: 185,
}
