import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'index-selectivity',
  name: '索引选择率与收益评估',
  category: '开发',
  description: '按表行数与去重值数算出字段选择率、平均命中行数，判断这个索引值不值得建、要不要用联合索引',
  keywords: ['索引', '选择率', 'selectivity', 'mysql', '基数', 'cardinality', '优化'],
  icon: 'filter',
  color: '#c2410c',
  order: 1130,
}
