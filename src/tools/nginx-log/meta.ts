import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'nginx-log',
  name: 'Nginx 日志格式生成',
  category: '开发',
  description: '生成 log_format 配置并解析真实访问日志行，把一行日志拆成地址、状态码、耗时、UA 等字段',
  keywords: ['nginx', '日志', 'log_format', 'access.log', '解析'],
  icon: 'terminal',
  color: '#15803d',
  order: 290,
}
