import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'regex-dialect',
  name: '正则方言兼容检查',
  category: '开发',
  description: '检查一条正则用到的语法在 JS、Python、PHP、Go、POSIX 里是否都能跑，指出不兼容点和改写建议',
  keywords: ['正则', 'regex', '兼容', 'python', 'php', 'go', 'pcre', '方言'],
  icon: 'shield',
  color: '#0891b2',
  order: 1121,
}
