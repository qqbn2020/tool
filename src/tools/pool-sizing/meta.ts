import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'pool-sizing',
  name: '连接池容量估算',
  category: '开发',
  description: '按 QPS 与响应时间用利特尔法则算出理论并发，给出连接池大小、内存占用与排队风险提示',
  keywords: ['连接池', 'pool', '并发', 'qps', 'littles law', 'mysql', 'redis', '容量规划'],
  icon: 'database',
  color: '#1d4ed8',
  order: 1129,
}
