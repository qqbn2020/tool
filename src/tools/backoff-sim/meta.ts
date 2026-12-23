import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'backoff-sim',
  name: '重试与退避策略模拟',
  category: '开发',
  description: '按指数退避、抖动、最大次数算出每次重试的等待与累计耗时，对比无抖动/满抖动的最坏情况',
  keywords: ['重试', 'retry', '退避', 'backoff', 'jitter', '抖动', '超时'],
  icon: 'history',
  color: '#0891b2',
  order: 1126,
}
