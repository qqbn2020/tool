import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'json-flatten',
  name: 'JSON 扁平化与还原',
  category: '开发',
  description: '把嵌套 JSON 压成 a.b.c 形式的单层键值，或把扁平键路径还原成嵌套结构，分隔符可换',
  keywords: ['json', '扁平化', 'flatten', '展开', '路径'],
  icon: 'layers',
  color: '#0284c7',
  order: 177,
}
