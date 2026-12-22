import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'cjk-segment',
  name: '中文分词与词频',
  category: '文本',
  description: '用浏览器原生分词把中文切成词并统计词频，可导出词表，适合做标题分析与关键词提取',
  keywords: ['分词', '中文分词', '词频', '关键词', 'segmenter', '文本分析'],
  icon: 'list',
  color: '#0284c7',
  order: 933,
}
