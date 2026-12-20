import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'npmrc-gen',
  name: '.npmrc 配置生成',
  category: '开发',
  description: '生成 .npmrc：镜像源、作用域源、精确版本、引擎校验与私有 registry 令牌占位',
  keywords: ['npmrc', 'npm', 'registry', '镜像', '私有源'],
  icon: 'gear',
  color: '#c2410c',
  order: 324,
}
