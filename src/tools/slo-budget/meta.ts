import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'slo-budget',
  name: 'SLO 错误预算计算',
  category: '开发',
  description: '给定 SLO 目标、时间窗口与流量，算出允许失败数、已用预算、剩余比例与按当前速率多久烧完',
  keywords: ['slo', 'sli', '错误预算', 'error budget', '可用性', '运维', '告警'],
  icon: 'chart',
  color: '#0f766e',
  order: 1127,
}
