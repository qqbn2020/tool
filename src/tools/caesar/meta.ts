import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'caesar',
  name: '凯撒密码',
  category: '安全',
  description: '按位移加密解密，并列出 1–25 全部位移结果用于暴力破解，保留大小写与非字母字符',
  keywords: ['凯撒', 'caesar', '位移密码', '古典密码', '暴力破解', 'rot'],
  icon: 'lock',
  color: '#0f766e',
  order: 67,
}
