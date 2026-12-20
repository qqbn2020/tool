import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'uuid-v7',
  name: 'UUID v7 生成与解析',
  category: '开发',
  description: '生成带毫秒时间戳的 UUID v7（前 48 位是时间），或解析已有 v7 的生成时间、版本与变体',
  keywords: ['uuid', 'uuid7', '时间有序', '主键', 'ulid 对比'],
  icon: 'fingerprint',
  color: '#7c3aed',
  order: 176,
}
