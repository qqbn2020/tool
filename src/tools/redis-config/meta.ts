import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'redis-config',
  name: 'redis.conf 建议',
  category: '开发',
  description: '按内存上限与持久化需求生成 redis.conf 片段，含淘汰策略、AOF、慢查询与安全项',
  keywords: ['redis', 'redis.conf', '淘汰策略', '持久化', 'aof'],
  icon: 'layers',
  color: '#b91c1c',
  order: 328,
}
