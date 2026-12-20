import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'image-sharpen',
  name: '图片锐化与柔化',
  category: '图片',
  description: '用 3×3 卷积核做锐化、浮雕或高斯柔化，可调强度并导出 PNG',
  keywords: ['锐化', '模糊', '卷积', '图片'],
  icon: 'wand',
  color: '#be185d',
  order: 419,
}
