import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'pwd-strength',
  name: '密码强度评估',
  category: '安全',
  description: '按字符集估算熵值与破解耗时，检查弱模式并给出改进建议，全程本地计算',
  keywords: ['密码强度', '熵', '破解时间', 'password strength', '弱口令'],
  icon: 'shield',
  color: '#15803d',
  order: 86,
}
