import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'nginx-upstream-tuning',
  name: 'Nginx 连接容量与 upstream 调优',
  category: '开发',
  description: '按 QPS 与响应时间算 worker_connections 够不够，顺带算出 upstream keepalive 该开多大、TIME_WAIT 会不会耗尽端口',
  keywords: ['nginx', 'upstream', 'keepalive', 'worker_connections', '502', '504', 'time_wait'],
  icon: 'sitemap',
  color: '#15803d',
  order: 1141,
}
