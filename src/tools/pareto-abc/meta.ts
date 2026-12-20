import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'pareto-abc',
  name: '帕累托 ABC 分析',
  category: '数学',
  description: '按数值降序累计占比，自动划分 A/B/C 类并输出帕累托表。',
  keywords: ['帕累托', 'ABC', '二八法则', '占比', '库存'],
  icon: 'chart',
  color: '#0f766e',
  order: 563,
}