import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'hmac',
  name: 'HMAC 签名',
  category: '安全',
  description: '用 Web Crypto 计算 HMAC-SHA1/256/384/512 的 hex 与 base64，可顺带做 PBKDF2 密钥派生',
  keywords: ['hmac', '签名', 'web crypto', 'pbkdf2', 'sha256'],
  icon: 'key',
  color: '#0d9488',
  order: 160,
}
