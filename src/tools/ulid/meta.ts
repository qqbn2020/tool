import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'ulid',
  name: 'ULID 生成与解析',
  category: '开发',
  description: '生成按时间有序的 ULID（26 位 Crockford Base32），或解析已有 ULID 里的毫秒时间戳',
  keywords: ['ulid', 'id', '雪花', '有序 id', '主键'],
  icon: 'fingerprint',
  color: '#7c3aed',
  order: 154,
}
