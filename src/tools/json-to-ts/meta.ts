import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'json-to-ts',
  name: 'JSON 转 TypeScript',
  category: '开发',
  description: '根据 JSON 结构自动生成 TypeScript interface 或 type 定义，支持嵌套与数组',
  keywords: ['json', 'typescript', 'ts', 'interface', '类型', '生成'],
  icon: 'wand',
  color: '#3b82f6',
  order: 18,
}
