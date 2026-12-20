import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'openapi-gen',
  name: 'OpenAPI 骨架生成',
  category: '开发',
  description: '粘贴一段 JSON 响应示例，推断字段类型生成 OpenAPI 3 的 paths 与 components 骨架',
  keywords: ['openapi', 'swagger', 'api', '文档'],
  icon: 'code',
  color: '#1d4ed8',
  order: 450,
}
