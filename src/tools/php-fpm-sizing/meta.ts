import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'php-fpm-sizing',
  name: 'PHP-FPM 进程数估算',
  category: '开发',
  description: '按内存上限和并发量算 pm.max_children 该设多少，给出 dynamic 模式下 start/min/max spare 的配套值',
  keywords: ['php-fpm', 'pm.max_children', '并发', '内存', 'pm dynamic', '排队'],
  icon: 'gear',
  color: '#0891b2',
  order: 1137,
}
