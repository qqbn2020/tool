import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'img-metadata-strip',
  name: '图片元数据剥离/净化',
  category: '图片',
  description: '通过重绘画布清除图片中的 EXIF、GPS 等元数据，保护隐私。',
  keywords: ["元数据","EXIF","隐私","图片"],
  icon: 'shield',
  color: '#f43f5e',
  order: 837,
}
