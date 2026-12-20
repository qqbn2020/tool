import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'text-clean',
  name: '文本清洗',
  category: '文本',
  description: '一键去除多余空白、空行、HTML 标签、URL、表情与控制字符，并合并重复标点',
  keywords: ['清洗', '去空格', '去标签', '整理'],
  icon: 'filter',
  color: '#0d9488',
  order: 385,
}
