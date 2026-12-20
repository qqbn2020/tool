import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'text-bom',
  name: 'BOM 检测与增删',
  category: '编码',
  description: '检测文本开头是否带 UTF-8 / UTF-16 BOM，并一键添加或去除',
  keywords: ['bom', 'utf-8', '乱码', '编码'],
  icon: 'code',
  color: '#0f766e',
  order: 441,
}
