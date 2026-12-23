import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'schema-to-types',
  name: 'JSON Schema 转 TS / Zod',
  category: '开发',
  description: '把 draft-07 JSON Schema 转成 TypeScript 接口或 Zod 校验代码，支持 $ref、oneOf/anyOf/allOf、枚举与格式',
  keywords: ['json schema', 'typescript', 'zod', '接口定义', 'codegen', 'draft-07'],
  icon: 'braces',
  color: '#2563eb',
  order: 1102,
}
