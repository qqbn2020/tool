import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'husky-hooks',
  name: 'Git Hooks 配置生成',
  category: '开发',
  description: '生成 husky + lint-staged + commitlint 的提交钩子配置与安装命令，提交前自动检查',
  keywords: ['git', 'husky', 'hooks', 'lint-staged', 'commitlint'],
  icon: 'wrench',
  color: '#a16207',
  order: 310,
}
