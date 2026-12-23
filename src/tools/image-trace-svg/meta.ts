import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'image-trace-svg',
  name: '图片转 SVG 描摹',
  category: '图片',
  description: '把位图轮廓描摹成矢量 SVG，可调阈值与简化精度，适合印章、Logo、剪影、手写字转矢量',
  keywords: ['SVG', '描摹', '矢量化', '轮廓', '转矢量', 'Logo'],
  icon: 'wand',
  color: '#a855f7',
  order: 1070,
}
