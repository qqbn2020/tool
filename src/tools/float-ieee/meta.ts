import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'float-ieee',
  name: 'IEEE 754 浮点拆解',
  category: '开发',
  description: '把一个十进制数拆成 IEEE 754 单精度 / 双精度的符号、指数与尾数位，看 0.1 为什么不精确',
  keywords: ['ieee754', '浮点', '精度', '单精度', '双精度', '二进制', 'float'],
  icon: 'hashtag',
  color: '#0284c7',
  order: 134,
}
