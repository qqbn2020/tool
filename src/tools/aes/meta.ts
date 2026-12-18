import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'aes',
  name: 'AES 加解密',
  category: '安全',
  description: 'AES-GCM 文本加解密，口令经 PBKDF2 派生密钥，数据仅本地处理',
  keywords: ['aes', '加密', '解密', 'encrypt', 'decrypt', '密码'],
  icon: 'lock',
  color: '#6366f1',
  order: 8,
}
