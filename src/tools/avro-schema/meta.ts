import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'avro-schema',
  name: 'Avro Schema 互转',
  category: '开发',
  description: 'Avro schema 与 JSON Schema / TypeScript 互转，处理 record、enum、array、map、union 与 null 可空差异',
  keywords: ['avro', 'json schema', 'typescript', 'kafka', 'schema', 'registry'],
  icon: 'layers',
  color: '#8b5cf6',
  order: 1112,
}
