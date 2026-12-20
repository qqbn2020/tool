import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'ci-calc',
  name: '置信区间与样本量',
  category: '数学',
  description: '均值与比例的置信区间、误差范围反推所需样本量，支持 90/95/99% 置信水平与有限总体校正',
  keywords: ['置信区间', '置信水平', '样本量', '误差范围', '抽样', 'wilson', '统计'],
  icon: 'chart',
  color: '#6d28d9',
  order: 110,
}
