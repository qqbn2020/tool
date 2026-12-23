import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'image-phash',
  name: '感知哈希查重',
  category: '图片',
  description: '批量比对图片的感知哈希（dHash），按汉明距离找出重复图与近似图，本地完成不上传',
  keywords: ['查重', '重复图片', '相似图', '感知哈希', 'dHash', 'pHash'],
  icon: 'fingerprint',
  color: '#0d9488',
  order: 1064,
}
