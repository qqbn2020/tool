import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'clamp-calc',
  name: 'clamp 流体字号',
  category: '开发',
  description: '给最小/最大字号与两个断点，算出 CSS clamp() 的斜率与截距，并列出常见屏宽的实际字号',
  keywords: ['clamp', '流体排版', '响应式', 'vw', '字号', 'css'],
  icon: 'ruler',
  color: '#7c3aed',
  order: 157,
}
