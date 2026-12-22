import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'pdf-extract-text',
  name: 'PDF 提取文本',
  category: '开发',
  description: '按页提取 PDF 里的文字并按页分隔导出 TXT，扫描件（纯图片 PDF）识别不出文字',
  keywords: ['pdf', 'pdf 转文本', '提取文字', 'pdf 内容', 'pdf 转 txt'],
  icon: 'file',
  color: '#06b6d4',
  order: 916,
}
