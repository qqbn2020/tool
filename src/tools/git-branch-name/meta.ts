import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'git-branch-name',
  name: 'Git 分支名生成',
  category: '开发',
  description: '按 Conventional Branch 规则把「类型 + 单号 + 标题」拼成规范分支名，校验非法字符与长度',
  keywords: ['git', 'branch', '分支命名', 'conventional', '规范'],
  icon: 'code',
  color: '#a21caf',
  order: 283,
}
