import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'totp',
  name: 'TOTP 动态验证码',
  category: '安全',
  description: '用 Base32 密钥在本地生成两步验证动态码，支持 6/8 位、30/60 秒与 SHA1/256/512',
  keywords: ['totp', 'otp', '动态验证码', '两步验证', '2fa', 'google authenticator', 'hmac'],
  icon: 'shield',
  color: '#047857',
  order: 71,
}
