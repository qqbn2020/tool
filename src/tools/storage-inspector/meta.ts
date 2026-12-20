import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'storage-inspector',
  name: '本地存储查看器',
  category: '开发',
  description: '列出本站在 localStorage / sessionStorage 里的键值，可搜索、复制与导出 JSON',
  keywords: ['localStorage', 'sessionStorage', '存储', '调试'],
  icon: 'database',
  color: '#0f766e',
  order: 409,
}
