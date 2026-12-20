import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'mysql-config',
  name: 'my.cnf 参数建议',
  category: '开发',
  description: '按服务器内存与连接数算出 InnoDB 缓冲池、日志与连接相关参数，生成 my.cnf 片段',
  keywords: ['mysql', 'my.cnf', 'innodb', '调优', '数据库'],
  icon: 'database',
  color: '#1d4ed8',
  order: 327,
}
