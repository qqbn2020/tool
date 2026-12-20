import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'swift-bic',
  name: 'SWIFT / BIC 解析',
  category: '安全',
  description: '校验 8 位与 11 位 BIC 结构，拆出银行码、国家、地区、分行码并判断是否为主行',
  keywords: ['swift', 'bic', '国际汇款', '银行代码', 'iban'],
  icon: 'bank',
  color: '#0d9488',
  order: 248,
}
