import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'sensor-calib',
  name: '传感器标定换算器',
  category: '数学',
  description: '两点标定：把 ADC 原始值线性映射到物理量。',
  keywords: ["传感器","标定","ADC","线性映射","换算"],
  icon: 'ruler',
  color: '#6366f1',
  order: 575,
}
