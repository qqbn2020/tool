import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'escape-regex',
  name: '正则转义工具',
  category: '开发',
  description: '把普通字符串转义为可安全嵌入 RegExp 的字面量或构造函数写法。',
  keywords: ['正则转义', 'escape', 'RegExp', '特殊字符'],
  icon: 'terminal',
  color: '#be185d',
  order: 535,
}