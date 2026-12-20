import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'jwt',
  name: 'JWT 解析',
  category: '安全',
  description: '解码 JWT 的 Header 与 Payload，检查过期时间，可选校验 HS256 签名',
  keywords: ['jwt', 'token', '解析', '解码', 'jose', '登录'],
  icon: 'key',
  color: '#f59e0b',
  order: 17,
}
