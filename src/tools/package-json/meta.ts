import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'package-json',
  name: 'package.json 生成',
  category: '开发',
  description: '按项目类型生成 package.json，含常用 scripts、依赖清单、engines 与字段校验提示',
  keywords: ['package.json', 'npm', 'node', '依赖', '脚手架'],
  icon: 'file',
  color: '#16a34a',
  order: 309,
}
