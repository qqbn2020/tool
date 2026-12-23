import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'http-timeout-budget',
  name: '全链路超时预算',
  category: '开发',
  description: '按用户等待上限逐层分配网关/应用/DB/缓存的超时，检查层层递减与重试放大导致的超时错位',
  keywords: ['超时', 'timeout', '预算', 'nginx', 'curl', 'pdo', '重试', '链路'],
  icon: 'clock',
  color: '#c2410c',
  order: 1139,
}
