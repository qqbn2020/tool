import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'image-upscale',
  name: '超分放大（插值锐化）',
  category: '图片',
  description: 'Lanczos3 / 双三次 / 最近邻三种重采样放大到 2–4 倍，附带降噪与 USM 锐化，纯本地无模型',
  keywords: ['放大', '超分', 'upscale', 'Lanczos', '插值', '锐化', '清晰度'],
  icon: 'wand',
  color: '#6366f1',
  order: 1090,
}
