import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'svg-sprite',
  name: 'SVG 雪碧图合并',
  category: '开发',
  description: '把多个 SVG 合并成 symbol 精灵图，自动提取 id 与 viewBox，附 <use> 引用示例',
  keywords: ['svg', 'sprite', 'symbol', '图标', '雪碧图'],
  icon: 'layers',
  color: '#0e7490',
  order: 221,
}
