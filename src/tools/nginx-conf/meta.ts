import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'nginx-conf',
  name: 'Nginx 配置生成',
  category: '开发',
  description: '按域名与上游生成反向代理、SPA 静态站、PHP-FPM、HTTPS 跳转四类 server 块，含 gzip 与缓存头',
  keywords: ['nginx', '反代', 'proxy_pass', 'spa', 'php-fpm', 'https'],
  icon: 'gear',
  color: '#0f766e',
  order: 208,
}
