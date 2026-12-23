import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'type-contract-check',
  name: 'TS 类型对 JSON 校验',
  category: '开发',
  description: '拿 TS 的 interface / type 当契约，检查接口返回的 JSON 实样缺了哪些字段、类型是否对不上',
  keywords: ['typescript', 'interface', 'json', '校验', '接口契约', 'mock', '字段缺失'],
  icon: 'fingerprint',
  color: '#0d9488',
  order: 1135,
}
