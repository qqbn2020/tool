import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'img-blur-detect',
  name: '图片模糊度检测器',
  category: '图片',
  description: '用拉普拉斯方差估算图片清晰度，判断是否失焦模糊。',
  keywords: ["模糊度","清晰度","图片"],
  icon: 'search',
  color: '#f43f5e',
  order: 830,
}
