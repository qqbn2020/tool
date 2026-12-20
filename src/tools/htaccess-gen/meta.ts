import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'htaccess-gen',
  name: '.htaccess 规则生成',
  category: '开发',
  description: '勾选 HTTPS 跳转、www 归一、缓存、压缩、SPA 回退与防盗链，生成可直接上线的 .htaccess',
  keywords: ['htaccess', 'apache', '重写', '缓存', 'gzip'],
  icon: 'gear',
  color: '#b45309',
  order: 246,
}
