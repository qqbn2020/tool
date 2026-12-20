import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'css-vars',
  name: 'CSS 变量生成',
  category: '开发',
  description: '选一个主色与尺度，生成含明暗阶梯、圆角、间距、字号的 :root 变量块，实时预览并一键复制',
  keywords: ['css 变量', 'css variables', '设计令牌', '主题', '色阶', 'root'],
  icon: 'layers',
  color: '#0284c7',
  order: 115,
}
