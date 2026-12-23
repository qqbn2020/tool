import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'image-region-blur',
  name: '局部打码',
  category: '图片',
  description: '框选图片任意区域做马赛克、高斯模糊、纯色遮挡，适合打码隐私信息、证件号、头像与昵称',
  keywords: ['打码', '马赛克', '遮挡', '模糊', '隐私', '脱敏'],
  icon: 'grip',
  color: '#dc2626',
  order: 1065,
}
