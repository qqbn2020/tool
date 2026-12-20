import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'z-test',
  name: '单样本 Z 检验',
  category: '数学',
  description: '已知总体标准差时检验样本均值，输出 Z 值、双侧与单侧 p 值、置信区间',
  keywords: ['z检验', '假设检验', 'p值', '显著性', '正态'],
  icon: 'chart',
  color: '#0e7490',
  order: 357,
}
