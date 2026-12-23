import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'ddl-to-model',
  name: '建表 SQL 转 ORM 模型',
  category: '开发',
  description: '把 CREATE TABLE 转成 Eloquent 模型、Prisma model 或 TypeORM 实体，自动带上类型映射、可填字段与索引',
  keywords: ['ddl', 'create table', 'eloquent', 'prisma', 'typeorm', '模型生成'],
  icon: 'database',
  color: '#0ea5e9',
  order: 1104,
}
