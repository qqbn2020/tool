import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'hash-batch',
  name: '批量文本哈希',
  category: '安全',
  description: '多行文本逐行计算 MD5 / SHA-1 / SHA-256 / SHA-512，输出 hash 与原文对照',
  keywords: ['hash', 'md5', 'sha256', '批量'],
  icon: 'hash',
  color: '#0891b2',
  order: 390,
}
