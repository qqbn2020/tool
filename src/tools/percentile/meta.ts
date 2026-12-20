import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'percentile',
  name: '百分位与排名',
  category: '数学',
  description: '给一组数据算任意值的百分位排名，或反查 P50 / P90 / P95，支持含并列与线性插值两种口径',
  keywords: ['百分位', '分位数', '排名', 'p95', 'percentile'],
  icon: 'chart',
  color: '#c2410c',
  order: 252,
}
