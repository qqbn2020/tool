import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'gitattributes-gen',
  name: '.gitattributes 生成',
  category: '开发',
  description: '按换行符、二进制类型、Linguist 标记与 Git LFS 规则生成 .gitattributes。',
  keywords: ['gitattributes', '换行', 'LFS', 'git', '二进制'],
  icon: 'code',
  color: '#1e40af',
  order: 544,
}