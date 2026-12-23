import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'redis-memory',
  name: 'Redis 内存与规模估算',
  category: '开发',
  description: '按 key 数量、长度与 TTL 估算内存占用、单实例是否够用，并给出 maxmemory 与淘汰策略建议',
  keywords: ['redis', '内存', '估算', 'maxmemory', 'key', '容量', '淘汰策略'],
  icon: 'layers',
  color: '#dc2626',
  order: 1131,
}
