import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'commit-msg',
  name: '提交信息生成器',
  category: '开发',
  description: '按 Conventional Commits 拼出 type(scope): subject，自动校验长度、大小写与破坏性变更标记',
  keywords: ['git', 'commit', 'conventional', '约束式提交', 'changelog'],
  icon: 'diff',
  color: '#7c3aed',
  order: 223,
}
