import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'image-diff',
  name: '图片找不同',
  category: '图片',
  description: '两张图逐像素对比，标出差异热区与占比，改版验收、素材比对不用盯屏幕',
  keywords: ['图片对比', '找不同', '像素差异', 'diff', '验收', '热区'],
  icon: 'diff',
  color: '#dc2626',
  order: 1150,
}
