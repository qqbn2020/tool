import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'svg-minify',
  name: 'SVG 压缩',
  category: '开发',
  description: '去掉 SVG 注释、XML 声明、编辑器元数据与冗余空白，压缩数值小数位，体积变化实时可见',
  keywords: ['svg', '压缩', 'minify', '图标', '优化'],
  icon: 'compress',
  color: '#0e7490',
  order: 206,
}
