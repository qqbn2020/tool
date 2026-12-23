import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'prisma-to-ddl',
  name: 'Prisma Schema 转建表 SQL',
  category: '开发',
  description: '把 Prisma 的 model / enum 转成 MySQL 或 PostgreSQL 的 CREATE TABLE，包含主键、唯一键、索引、外键和默认值',
  keywords: ['prisma', 'ddl', 'create table', 'mysql', 'postgres', 'schema', '迁移'],
  icon: 'database',
  color: '#2d3748',
  order: 1107,
}
