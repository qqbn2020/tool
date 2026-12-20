import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'pbkdf2',
  name: 'PBKDF2 派生密钥',
  category: '安全',
  description: '用 WebCrypto 按 PBKDF2 从口令派生密钥，支持 SHA-256/512、任意轮数与盐，含耗时统计',
  keywords: ['pbkdf2', '密钥派生', 'kdf', '口令', '迭代'],
  icon: 'lock',
  color: '#4338ca',
  order: 358,
}
