import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'theme-tokens',
  name: '主题色板与 CSS 变量',
  category: '开发',
  description: '给一个主色，生成 50–900 的色阶、语义化 CSS 变量（light/dark 两套）以及关键配色的 WCAG 对比度报告',
  keywords: ['css 变量', '设计令牌', '主题', '对比度', 'wcag', 'dark mode'],
  icon: 'palette',
  color: '#db2777',
  order: 1114,
}
