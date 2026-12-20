import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'bayes',
  name: '贝叶斯计算器',
  category: '数学',
  description: '由先验概率、灵敏度与假阳性率算出后验概率，附似然比与万人规模直观换算',
  keywords: ['贝叶斯', '先验', '后验', '似然', '条件概率', '假阳性', '筛查'],
  icon: 'calculator',
  color: '#6d28d9',
  order: 112,
}
