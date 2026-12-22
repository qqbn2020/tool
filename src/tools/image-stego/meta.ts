import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'image-stego',
  name: '图片隐写',
  category: '安全',
  description: '把文字隐藏进 PNG 图片的最低有效位，肉眼看不出差别，可再提取原文，全程本地',
  keywords: ['隐写', 'lsb', '藏文字', '水印溯源', 'steganography'],
  icon: 'fingerprint',
  color: '#10b981',
  order: 939,
}
