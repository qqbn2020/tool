import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'battery-life',
  name: '电池续航估算',
  category: '生活',
  description: '按电池容量、负载电流与效率估算使用时长，含串联并联与自放电',
  keywords: ['电池', '续航', 'mAh', '放电'],
  icon: 'clock',
  color: '#166534',
  order: 458,
}
