import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'pdf-page-number',
  name: 'PDF 加页码',
  category: '开发',
  description: '给 PDF 每页加「第 N 页 / 共 M 页」页码，可调位置、起始编号与字号，支持中文页脚',
  keywords: ['pdf', '页码', '页眉页脚', '编号', '排版'],
  icon: 'hashtag',
  color: '#8b5cf6',
  order: 920,
}
