import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'rsa-encrypt',
  name: 'RSA 公钥加密',
  category: '安全',
  description: '导入 PEM 公钥加密文本或私钥解密，走 RSA-OAEP SHA-256，输出 Base64',
  keywords: ['rsa', '加密', '解密', 'pem', 'oaep'],
  icon: 'lock',
  color: '#7e22ce',
  order: 389,
}
