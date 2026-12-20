import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'jwt-build',
  name: 'JWT 生成与签名',
  category: '开发',
  description: '填 header 与 payload，用 HS256/384/512 本地签名出完整 JWT，可自动补 iat / exp 做接口联调',
  keywords: ['jwt', 'token', 'hs256', '签名', '联调'],
  icon: 'signature',
  color: '#7c3aed',
  order: 204,
}
