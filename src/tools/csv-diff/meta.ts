import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'csv-diff',
  name: 'CSV 差异对比器',
  category: '文本',
  description: '对比两份 CSV 找出增删的行。',
  keywords: ["CSV","差异","对比"],
  icon: 'diff',
  color: '#0ea5e9',
  order: 690,
}
