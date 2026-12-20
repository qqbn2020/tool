import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'csrf-token',
  name: 'CSRF Token 生成',
  category: '安全',
  description: '生成随机 CSRF token 与配套表单隐藏域、双提交 Cookie 校验代码片段',
  keywords: ['csrf', 'token', '表单', '安全'],
  icon: 'shield',
  color: '#4f46e5',
  order: 448,
}
