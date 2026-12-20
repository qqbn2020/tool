import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'image-posterize',
  name: '图片色彩分级',
  category: '图片',
  description: '把每个通道量化到 N 级，做出海报化 / 波普风的平涂效果，可调级数与抖动',
  keywords: ['posterize', '色彩分级', '波普', '海报'],
  icon: 'palette',
  color: '#be185d',
  order: 436,
}
