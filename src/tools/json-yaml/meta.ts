import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'json-yaml',
  name: 'JSON ↔ YAML',
  category: '开发',
  description: 'JSON 与 YAML（块格式）互转：支持嵌套对象、数组、注释行与常见标量类型，不引第三方 YAML 库',
  keywords: ['yaml', 'json', '转换', 'config', 'yml'],
  icon: 'braces',
  color: '#0e7490',
  order: 170,
}
