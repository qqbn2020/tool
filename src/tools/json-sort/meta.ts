import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'json-sort',
  name: 'JSON 键排序',
  category: '开发',
  description: '递归按字母序或自然序重排 JSON 对象的键，便于比对配置差异、生成稳定快照',
  keywords: ['json', '排序', 'key 排序', '格式化', 'diff'],
  icon: 'list',
  color: '#7c3aed',
  order: 171,
}
