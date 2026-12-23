import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'pdf-to-word',
  name: 'PDF 转 Word（保真 / 可编辑）',
  category: '开发',
  description: '两种模式：保真模式逐页转图嵌入 docx，版式 100% 不变；可编辑模式按行重组文字、识别字号标题，生成真可编辑的 Word',
  keywords: ['PDF转Word', 'PDF', 'docx', '转换', '保真', '可编辑', 'word'],
  icon: 'file',
  color: '#2563eb',
  order: 1094,
}
