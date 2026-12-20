import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'image-convert',
  name: '图片格式转换',
  category: '图片',
  description: 'PNG / JPEG / WebP 互转，可调质量与最大边长，转换前后体积对比一目了然，全程本地 Canvas',
  keywords: ['图片', 'webp', 'jpeg', 'png', '压缩', '转换'],
  icon: 'exchange',
  color: '#0d9488',
  order: 305,
}
