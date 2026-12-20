import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'tsconfig-gen',
  name: 'tsconfig.json 生成',
  category: '开发',
  description: '按目标环境勾选严格模式、模块体系与路径别名，生成可直接用的 tsconfig.json 与常用取舍说明',
  keywords: ['tsconfig', 'typescript', '配置', 'strict', 'paths'],
  icon: 'braces',
  color: '#2563eb',
  order: 299,
}
