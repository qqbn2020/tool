import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'tire-size',
  name: '轮胎规格换算',
  category: '生活',
  description: '解析 225/45R17 这类规格，算轮胎直径、周长与速度表误差，并给出升级尺寸建议',
  keywords: ['轮胎', '规格', '升级', '轮毂', '直径'],
  icon: 'ruler',
  color: '#0f766e',
  order: 256,
}
