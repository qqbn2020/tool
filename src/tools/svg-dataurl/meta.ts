import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'svg-dataurl',
  name: 'SVG 转 Data URI',
  category: '开发',
  description: '把 SVG 转成可内联的 data URI，可选 URL 编码或 base64，自动压缩空白并给出 CSS 用法',
  keywords: ['svg', 'data uri', 'base64', '内联', 'css'],
  icon: 'link',
  color: '#7c3aed',
  order: 243,
}
