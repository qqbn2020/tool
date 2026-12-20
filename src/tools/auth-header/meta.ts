import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'auth-header',
  name: '认证头构造与解析',
  category: '安全',
  description: '构造 Basic / Bearer / API Key 请求头，或解析已有头的类型与内容',
  keywords: ['basic', 'bearer', 'authorization', 'header'],
  icon: 'key',
  color: '#0369a1',
  order: 449,
}
