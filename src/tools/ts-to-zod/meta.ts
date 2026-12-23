import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'ts-to-zod',
  name: 'TypeScript 类型转 Zod',
  category: '开发',
  description: '把 interface / type 定义转成 zod schema，处理可空、可选、字面量联合、Record、元组与递归类型',
  keywords: ['zod', 'typescript', 'schema', '校验', 'type', 'interface'],
  icon: 'code',
  color: '#3178c6',
  order: 1108,
}
