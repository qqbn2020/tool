import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'json-to-class',
  name: 'JSON 转实体类',
  category: '开发',
  description: '根据 JSON 样例生成 PHP、Java、Go 实体类，自动推断字段类型并处理嵌套结构与数组',
  keywords: ['json', 'php', 'java', 'go', '实体类', 'class', 'struct', '生成'],
  icon: 'braces',
  color: '#7c3aed',
  order: 35,
}
