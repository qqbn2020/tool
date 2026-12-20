import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'timezone-abbr',
  name: '时区缩写速查',
  category: '时间',
  description: '查 CST、IST、BST 等时区缩写对应哪个地区、现在几点，实时换算偏移并标注夏令时与同名歧义',
  keywords: ['时区', '缩写', 'cst', 'utc', 'pst', '夏令时', 'timezone'],
  icon: 'clock',
  color: '#0284c7',
  order: 287,
}
