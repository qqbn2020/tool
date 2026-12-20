import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'regression',
  name: '一元线性回归',
  category: '数学',
  description: 'x/y 数据点拟合成直线，输出斜率、截距、R²、标准误与预测值',
  keywords: ['回归', '最小二乘', 'R²', '斜率', '预测'],
  icon: 'chart',
  color: '#0369a1',
  order: 356,
}
