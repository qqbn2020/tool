import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'eslint-config',
  name: 'ESLint Flat Config 生成',
  category: '开发',
  description: '按项目技术栈生成 eslint.config.js 扁平配置，含 TypeScript、React、Prettier 与忽略规则',
  keywords: ['eslint', 'lint', 'flat config', 'typescript', 'react'],
  icon: 'check',
  color: '#4b5563',
  order: 322,
}
