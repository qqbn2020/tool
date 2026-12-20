import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'timestamp-batch',
  name: '时间戳批量转换',
  category: '时间',
  description: '一列时间戳或日期批量互转，自动识别秒 / 毫秒与常见日期格式，逐行给出结果',
  keywords: ['时间戳', '批量', 'unix', '批量转换', 'iso', '时间'],
  icon: 'clock',
  color: '#f59e0b',
  order: 129,
}
