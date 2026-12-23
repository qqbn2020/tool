import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'db-index-size',
  name: '索引体积与写放大',
  category: '开发',
  description: '算清每张表的索引占多少磁盘、每次插入要额外写几倍',
  keywords: ['索引', 'index', '写放大', '磁盘', '表大小', 'innodb', '二级索引', '填充因子', 'buffer pool'],
  icon: 'table',
  color: '#7e22ce',
  order: 1159,
}
