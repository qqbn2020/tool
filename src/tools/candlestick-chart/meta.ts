import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'candlestick-chart',
  name: 'K 线图生成器',
  category: '开发',
  description: '手填或粘贴「日期, 开, 高, 低, 收」生成蜡烛图，支持涨跌配色切换和 MA5 / MA10 均线',
  keywords: ['K线', '蜡烛图', '股票', '行情', 'candlestick', '均线', '图表'],
  icon: 'line',
  color: '#dc2626',
  order: 1083,
}
