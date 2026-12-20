import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'contrast',
  name: '颜色对比度检查',
  category: '开发',
  description: '按 WCAG 公式计算前景与背景色的对比度，判定 AA / AAA 是否达标，附实时预览',
  keywords: ['对比度', 'wcag', '无障碍', 'a11y', '可读性', 'contrast ratio'],
  icon: 'shield',
  color: '#c026d3',
  order: 74,
}
