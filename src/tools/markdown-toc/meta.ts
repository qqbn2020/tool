import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'markdown-toc',
  name: 'Markdown 目录生成',
  category: '文本',
  description: '从 Markdown 标题提取目录，生成带 GitHub 锚点的链接列表，可限层级、可选有序列表',
  keywords: ['markdown', '目录', 'toc', '锚点', '标题'],
  icon: 'list',
  color: '#0ea5e9',
  order: 148,
}
