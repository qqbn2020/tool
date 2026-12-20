import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'html-to-text',
  name: 'HTML 转纯文本',
  category: '文本',
  description: '去标签提取正文，可选保留链接、列表符号与段落空行，直接得到可粘贴的纯文本',
  keywords: ['html', '纯文本', '去标签', '提取', 'markdown'],
  icon: 'quote',
  color: '#b45309',
  order: 237,
}
