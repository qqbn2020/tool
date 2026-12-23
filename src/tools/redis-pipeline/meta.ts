import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'redis-pipeline',
  name: 'Redis 批量读取收益计算',
  category: '开发',
  description: '循环 GET 100 次到底慢多少？算清单条、MGET、pipeline 三种写法的耗时差与提速倍数',
  keywords: ['redis', 'pipeline', 'mget', 'rtt', '性能', '批量', 'phpredis'],
  icon: 'bolt',
  color: '#dc2626',
  order: 1142,
}
