import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'oauth-pkce',
  name: 'OAuth PKCE 生成器',
  category: '开发',
  description: '生成 code_verifier 与 S256 challenge，或由已有 verifier 反算 challenge，对接 OAuth 2.1 授权码流程',
  keywords: ['oauth', 'pkce', 'code_challenge', 's256', '授权码'],
  icon: 'key',
  color: '#7c3aed',
  order: 205,
}
