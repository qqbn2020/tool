import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'lines-to-json',
  name: '行文本转数组',
  category: '文本',
  description: '把多行文本转成 JSON 数组、JS 数组或 SQL IN 列表，可选去空行去重。',
  keywords: ['行转数组', 'JSON数组', 'SQL IN', '列表'],
  icon: 'braces',
  color: '#15803d',
  order: 533,
}