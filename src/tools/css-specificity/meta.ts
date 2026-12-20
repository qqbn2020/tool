import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'css-specificity',
  name: 'CSS 选择器权重计算',
  category: '开发',
  description: '解析选择器并算出 (a,b,c) 权重与十六进制分数，对比哪条规则会赢，附 !important 与 :is/:where 的处理',
  keywords: ['css', 'specificity', '选择器', '权重', '优先级'],
  icon: 'layers',
  color: '#9333ea',
  order: 271,
}
