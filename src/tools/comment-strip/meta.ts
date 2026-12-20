import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'comment-strip',
  name: '代码注释剥离',
  category: '开发',
  description: '剥离 JS / CSS / HTML / SQL 注释并保留字符串内容',
  keywords: ['注释', '剥离', '压缩', '代码'],
  icon: 'code',
  color: '#475569',
  order: 507,
}