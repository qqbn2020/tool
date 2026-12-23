import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'git-explain',
  name: 'Git 命令解释器',
  category: '开发',
  description: '粘贴一条 Git 命令，逐段解释每个参数在做什么，标出危险等级并给出撤销办法',
  keywords: ['git', '命令', '解释', 'reset', 'rebase', '危险', '撤销'],
  icon: 'terminal',
  color: '#b45309',
  order: 1120,
}
