import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'laravel-env',
  name: 'Laravel .env 生成',
  category: '开发',
  description: '按应用、数据库、缓存队列与邮件配置生成 Laravel 的 .env，附部署时必须执行的命令',
  keywords: ['laravel', '.env', 'php', '配置', '部署'],
  icon: 'file',
  color: '#dc2626',
  order: 329,
}
