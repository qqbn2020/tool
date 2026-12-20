import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'punycode',
  name: 'Punycode 域名转换',
  category: '编码',
  description: '中文等非 ASCII 域名与 xn-- 形式互转，手写 RFC 3492 算法，顺带解释钓鱼域名风险',
  keywords: ['punycode', 'idn', '中文域名', 'xn--', '国际化域名'],
  icon: 'link',
  color: '#0891b2',
  order: 151,
}
