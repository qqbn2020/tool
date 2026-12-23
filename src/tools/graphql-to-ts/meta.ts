import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'graphql-to-ts',
  name: 'GraphQL Schema 转 TypeScript',
  category: '开发',
  description: '把 GraphQL SDL 里的 type / interface / enum / input / union 转成 TypeScript 类型，保留可空与列表结构',
  keywords: ['graphql', 'sdl', 'typescript', '类型生成', 'schema', 'codegen'],
  icon: 'braces',
  color: '#e10098',
  order: 1106,
}
