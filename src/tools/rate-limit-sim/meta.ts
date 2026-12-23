import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'rate-limit-sim',
  name: '限流算法模拟与 Nginx 参数',
  category: '开发',
  description: '模拟令牌桶、漏桶、固定/滑动窗口在突发流量下的放行与拒绝，并算出 limit_req 的 rate 与 burst',
  keywords: ['限流', 'rate limit', '令牌桶', '漏桶', '滑动窗口', 'limit_req', 'burst', 'nginx'],
  icon: 'bolt',
  color: '#ea580c',
  order: 1132,
}
