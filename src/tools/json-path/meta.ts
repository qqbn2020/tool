import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'json-path',
  name: 'JSON 路径查询',
  category: '开发',
  description: '用 a.b[0].c 或 a[*].name 形式批量查 JSON 值，支持通配与命中路径展示',
  keywords: ['json', 'jsonpath', '路径', '取值', '查询'],
  icon: 'braces',
  color: '#0369a1',
  order: 89,
}
