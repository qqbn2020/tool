import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'browserslist-gen',
  name: 'browserslist 生成',
  category: '开发',
  description: '按兼容目标生成 browserslist 配置，附各预设实际覆盖的浏览器与构建影响说明',
  keywords: ['browserslist', 'babel', 'autoprefixer', '兼容性', 'esbuild'],
  icon: 'filter',
  color: '#b45309',
  order: 341,
}
