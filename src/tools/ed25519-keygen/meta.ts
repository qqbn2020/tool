import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'ed25519-keygen',
  name: 'Ed25519 密钥与签名',
  category: '安全',
  description: '在浏览器生成 Ed25519 密钥对，对文本签名并验证签名是否有效',
  keywords: ['ed25519', '签名', '密钥', 'webcrypto'],
  icon: 'key',
  color: '#7e22ce',
  order: 403,
}
