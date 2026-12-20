import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'regex-explain',
  name: '正则拆解解释',
  category: '开发',
  description: '把正则按 token 拆开逐条解释含义，并提示回溯爆炸、贪婪匹配等常见坑',
  keywords: ['正则', 'regex', '解释', '回溯', '性能'],
  icon: 'search',
  color: '#b91c1c',
  order: 355,
}
