import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'db-replica-lag',
  name: '主从复制延迟预算',
  category: '开发',
  description: '按写入速率与回放能力算出从库延迟，判断会不会持续落后',
  keywords: ['主从', '复制', 'replication', '延迟', 'lag', 'binlog', '并行复制', '读写分离', '一致性'],
  icon: 'database',
  color: '#b91c1c',
  order: 1157,
}
