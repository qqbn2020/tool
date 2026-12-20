import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'cookie-parse',
  name: 'Cookie 解析与生成',
  category: '开发',
  description: '解析 Cookie / Set-Cookie 的每个属性，按 SameSite、Secure、前缀规则检查安全隐患',
  keywords: ['cookie', 'set-cookie', 'samesite', 'httponly', '会话'],
  icon: 'shield',
  color: '#a16207',
  order: 364,
}
