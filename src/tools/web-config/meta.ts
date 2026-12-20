import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'web-config',
  name: 'web.config 生成',
  category: '开发',
  description: '为 IIS / Windows 主机拼出 web.config：强制 HTTPS、SPA 回退、静态压缩、缓存头、隐藏敏感文件',
  keywords: ['iis', 'web.config', 'windows', 'rewrite', 'asp.net'],
  icon: 'gear',
  color: '#7c3aed',
  order: 260,
}
