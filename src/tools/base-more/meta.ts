import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'base-more',
  name: 'Base32 / Base58 / Base85',
  category: '编码',
  description: '常见「非 Base64」编码互转：Base32（TOTP、密钥）、Base58（比特币地址）、Base85（PDF/PostScript）',
  keywords: ['base32', 'base58', 'base85', 'ascii85', '编码', '解码', 'totp', '比特币'],
  icon: 'code',
  color: '#8b5cf6',
  order: 50,
}
