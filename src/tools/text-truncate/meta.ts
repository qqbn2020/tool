import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'text-truncate',
  name: '文本截断工具',
  category: '文本',
  description: '按字符、词数或字节截断并加省略号，附预览宽度',
  keywords: ['截断', '省略号', '字数', '摘要'],
  icon: 'list',
  color: '#7c3aed',
  order: 510,
}