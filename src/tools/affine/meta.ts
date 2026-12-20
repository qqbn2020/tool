import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'affine',
  name: '仿射密码',
  category: '安全',
  description: '仿射密码 a·x+b mod 26 加解密，一键切到 ROT13 与 Atbash，并校验 a 的可逆性',
  keywords: ['仿射密码', 'affine', 'ROT13', 'Atbash', '古典密码'],
  icon: 'key',
  color: '#0d9488',
  order: 96,
}
