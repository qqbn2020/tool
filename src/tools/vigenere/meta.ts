import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'vigenere',
  name: '维吉尼亚密码',
  category: '安全',
  description: '用关键词做多表替换，把明文扩散成无明显频率特征的密文；支持往返解密与密钥流展示',
  keywords: ['维吉尼亚', 'vigenere', '多表替换', '古典密码', '关键词加密'],
  icon: 'key',
  color: '#115e59',
  order: 68,
}
