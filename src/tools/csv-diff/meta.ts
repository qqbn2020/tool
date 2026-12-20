import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'csv-diff',
  name: 'CSV 按主键对比',
  category: '文本',
  description: '两份 CSV 按主键列比对，列出新增、删除与逐字段修改，适合对账、导入前后核对与配置变更审阅',
  keywords: ['csv', '对比', 'diff', '主键', '对账', '变更'],
  icon: 'diff',
  color: '#b45309',
  order: 288,
}
