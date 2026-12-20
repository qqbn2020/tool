import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'led-resistor',
  name: 'LED 限流电阻计算',
  category: '数学',
  description: '按电源电压、LED 正向压降与电流算限流电阻，给出标准阻值',
  keywords: ['LED', '限流电阻', '欧姆', '压降'],
  icon: 'bolt',
  color: '#c2410c',
  order: 457,
}
