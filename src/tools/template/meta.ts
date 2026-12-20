import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'template',
  name: '文本模板填充',
  category: '文本',
  description: '用 {{占位符}} 批量替换成实际值，支持变量多行一一对应，一次生成多份文案',
  keywords: ['模板', '占位符', '批量替换', '变量', '群发', '文案'],
  icon: 'braces',
  color: '#0284c7',
  order: 48,
}
