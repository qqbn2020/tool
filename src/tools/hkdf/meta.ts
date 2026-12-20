import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'hkdf',
  name: 'HKDF 密钥派生',
  category: '安全',
  description: '用 HKDF-SHA256 从主密钥派生多个子密钥，支持 info 上下文与任意长度输出',
  keywords: ['hkdf', '密钥派生', 'kdf', '子密钥', 'sha256'],
  icon: 'key',
  color: '#6d28d9',
  order: 359,
}
