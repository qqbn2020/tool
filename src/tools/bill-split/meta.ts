import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'bill-split',
  name: '账单分账与小费',
  category: '生活',
  description: '总额含折扣、小费后按人数平摊，给出每人应付、按整元进位后的差额，聚餐结账不再算错',
  keywords: ['AA', '分账', '小费', '折扣', '聚餐'],
  icon: 'coins',
  color: '#ea580c',
  order: 194,
}
