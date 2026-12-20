import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'iban',
  name: 'IBAN 校验与解析',
  category: '安全',
  description: '按 ISO 13616 用 mod-97 校验 IBAN，并拆出国家、银行代码、账号与格式化写法',
  keywords: ['iban', 'mod97', '银行账号', '国际汇款', '校验'],
  icon: 'bank',
  color: '#0d9488',
  order: 228,
}
