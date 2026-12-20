import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'sql-ddl-gen',
  name: 'CREATE TABLE 生成',
  category: '开发',
  description: '从「字段 类型 约束」清单生成 MySQL / PostgreSQL 建表语句，自动加主键与时间戳。',
  keywords: ['建表', 'DDL', 'CREATE TABLE', 'MySQL', 'PostgreSQL'],
  icon: 'database',
  color: '#15803d',
  order: 545,
}