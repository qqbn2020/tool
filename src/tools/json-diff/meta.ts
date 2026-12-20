import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'json-diff',
  name: 'JSON 结构对比',
  category: '开发',
  description: '结构化比较两个 JSON，按字段路径列出新增、删除、改动的项，适合对接口返回与配置差异',
  keywords: ['json', 'diff', '对比', '差异', '接口', '配置', '比较'],
  icon: 'diff',
  color: '#6366f1',
  order: 51,
}
