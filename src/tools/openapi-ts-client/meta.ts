import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'openapi-ts-client',
  name: 'OpenAPI 3 转 TS 客户端',
  category: '开发',
  description: '把 OpenAPI 3 文档的 components.schemas 转成 TS 类型，并按 paths 生成带类型的 fetch 调用函数',
  keywords: ['openapi', 'swagger', 'typescript', 'client', '接口文档', 'codegen'],
  icon: 'link',
  color: '#0ea5e9',
  order: 1111,
}
