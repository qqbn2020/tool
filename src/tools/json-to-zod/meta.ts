import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'json-to-zod',
  name: 'JSON 转 Zod Schema',
  category: '开发',
  description: '把 JSON 样本生成可直接用的 Zod 校验代码，支持多份样本合并推断可选字段、联合类型与 email/uuid/日期等格式',
  keywords: ['zod', 'schema', '校验', 'TypeScript', 'JSON', '生成代码', '类型推断'],
  icon: 'shield',
  color: '#3b82f6',
  order: 1097,
}
