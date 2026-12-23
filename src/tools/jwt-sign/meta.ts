import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'jwt-sign',
  name: 'JWT 签发（HS 系列）',
  category: '安全',
  description: '在浏览器本地用 HMAC 生成 HS256/384/512 的 JWT，支持自定义声明与过期时间，附解码预览',
  keywords: ['jwt', 'token', 'hs256', 'sign', '签发', 'hmac', 'base64url'],
  icon: 'signature',
  color: '#9333ea',
  order: 1143,
}
