import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'text-summary',
  name: '文本摘要',
  category: '文本',
  description: '抽取式摘要：按词频给句子打分，挑出最关键的几句，输出保留原文顺序的浓缩版',
  keywords: ['摘要', '文本摘要', '抽取式', '关键词', '浓缩', '阅读理解'],
  icon: 'quote',
  color: '#0ea5e9',
  order: 142,
}
