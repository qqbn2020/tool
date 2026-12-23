import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'mysql-lock-wait',
  name: 'MySQL 锁等待与死锁推演',
  category: '开发',
  description: '按两个以上事务的执行顺序推演行锁/间隙锁冲突、等待链与死锁，定位是哪句 SQL 卡住了谁',
  keywords: ['mysql', '死锁', '锁等待', '行锁', '间隙锁', 'innodb', '事务'],
  icon: 'lock',
  color: '#be123c',
  order: 1140,
}
