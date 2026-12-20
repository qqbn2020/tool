import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'rsa-keygen',
  name: 'RSA 密钥对生成',
  category: '安全',
  description: '在浏览器本地生成 RSA 密钥对并导出 PEM，支持 2048/3072/4096 位与 OAEP / PSS 用途',
  keywords: ['rsa', '密钥对', 'pem', 'openssl', '非对称'],
  icon: 'key',
  color: '#9333ea',
  order: 373,
}
