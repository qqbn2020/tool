import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'text-wrap',
  name: '按宽度折行',
  category: '文本',
  description: '按显示宽度自动折行：中文按 2 格、英文按空格断词，适合短信、终端与代码注释排版',
  keywords: ['折行', '换行', 'wrap', '宽度', '排版'],
  icon: 'list',
  color: '#0891b2',
  order: 214,
}
