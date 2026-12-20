import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'diff',
  name: '文本对比',
  category: '开发',
  description: '逐行对比两段文本，高亮新增与删除行，适合核对配置和代码改动',
  keywords: ['diff', '对比', '差异', '比较', '文本'],
  icon: 'diff',
  color: '#0ea5e9',
  order: 16,
}
