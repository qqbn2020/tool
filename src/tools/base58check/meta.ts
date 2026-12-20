import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'base58check',
  name: 'Base58Check 校验',
  category: '编码',
  description: '解码比特币风格的 Base58Check 字符串，校验双 SHA-256 校验和并拆出版本字节与负载',
  keywords: ['base58check', '比特币', '地址', '校验和', 'base58'],
  icon: 'shield',
  color: '#b45309',
  order: 276,
}
