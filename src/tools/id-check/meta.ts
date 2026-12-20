import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'id-check',
  name: '身份证 / 银行卡校验',
  category: '安全',
  description: '校验 18 位身份证号码与银行卡号的合法性，解析出生日期、性别、年龄、归属地与卡种',
  keywords: ['身份证', '银行卡', '校验', 'luhn', '号码', '实名', '卡种'],
  icon: 'fingerprint',
  color: '#0f766e',
  order: 43,
}
