import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'wordfreq',
  name: '词频统计',
  category: '文本',
  description: '粘贴文本统计词频：英文按单词、中文按二元组切分，可过滤停用词并导出对照表',
  keywords: ['词频', '统计', '出现次数', '关键词', '分词', '文本分析'],
  icon: 'font',
  color: '#0ea5e9',
  order: 132,
}
