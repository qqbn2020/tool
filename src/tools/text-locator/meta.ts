import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'text-locator',
  name: '行列定位查询',
  category: '文本',
  description: '输入全文中要查找的片段，返回所在的行号、列号与上下文。',
  keywords: ['行列', '定位', '查找', '行号', '偏移'],
  icon: 'search',
  color: '#0e7490',
  order: 566,
}