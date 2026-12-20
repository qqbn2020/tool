import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'otpauth-uri',
  name: 'OTP 验证器链接生成',
  category: '安全',
  description: '生成与解析 otpauth:// 链接，供 Google Authenticator、1Password 等验证器导入',
  keywords: ['otp', 'totp', 'authenticator', '2fa', 'otpauth'],
  icon: 'key',
  color: '#b91c1c',
  order: 316,
}
