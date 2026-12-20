import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'password-policy',
  name: '口令策略生成与校验',
  category: '安全',
  description: '生成口令策略说明与正则，并逐条校验给定密码是否满足',
  keywords: ['口令', '策略', '校验', '合规'],
  icon: 'shield',
  color: '#4f46e5',
  order: 433,
}
