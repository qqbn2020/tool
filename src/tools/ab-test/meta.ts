import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'ab-test',
  name: 'A/B 实验计算',
  category: '数学',
  description: '两组转化率做显著性检验，给出 z 值、p 值、置信区间与相对提升，判断提升是否可信',
  keywords: ['ab测试', '显著性', 'p值', '转化率', '假设检验', 'z检验', '置信区间'],
  icon: 'chart',
  color: '#7c3aed',
  order: 111,
}
