import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'json-schema',
  name: 'JSON Schema 生成与校验',
  category: '开发',
  description: '从 JSON 样例推断 JSON Schema（draft-07），再用 Schema 校验数据并定位错误路径',
  keywords: ['json', 'schema', 'jsonschema', '校验', '验证', '接口', '文档'],
  icon: 'sitemap',
  color: '#6366f1',
  order: 39,
}
