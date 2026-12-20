import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'linear-system',
  name: '线性方程组求解',
  category: '数学',
  description: '按行输入增广矩阵，高斯消元求唯一解，并判定无解或无穷多解',
  keywords: ['线性代数', '方程组', '高斯消元', '矩阵'],
  icon: 'table',
  color: '#1e3a8a',
  order: 383,
}
