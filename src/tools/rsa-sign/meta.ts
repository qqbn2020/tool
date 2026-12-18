import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'rsa-sign',
  name: 'RSA 签名验签',
  category: '安全',
  description: '生成 RSA 密钥对，用私钥签名、公钥验签，支持 PSS 与 PKCS#1 v1.5',
  keywords: ['rsa', '签名', '验签', 'sign', 'verify', '密钥', '非对称'],
  icon: 'signature',
  color: '#6366f1',
  order: 14,
}
