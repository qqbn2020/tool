import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'innodb-buffer-pool',
  name: 'InnoDB Buffer Pool 估算',
  category: '开发',
  description: '按数据量与内存算缓存命中率、落盘读放大和磁盘 IO 压力，给出 innodb_buffer_pool_size 建议',
  keywords: ['innodb', 'buffer pool', 'mysql', '命中率', '磁盘io', 'iops', '内存'],
  icon: 'database',
  color: '#6d28d9',
  order: 1138,
}
