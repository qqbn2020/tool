import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'sri-hash',
  name: 'SRI 完整性哈希',
  category: '开发',
  description: '为 script / link 标签生成 integrity 属性，支持 SHA-256/384/512 与多哈希组合',
  keywords: ['sri', 'integrity', 'cdn', '哈希', '安全'],
  icon: 'shield',
  color: '#0891b2',
  order: 366,
}
