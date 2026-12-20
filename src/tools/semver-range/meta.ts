import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'semver-range',
  name: 'semver 区间解析',
  category: '开发',
  description: '解释 ^ ~ >= 等版本区间含义，算出可接受的最低与最高版本，并校验指定版本。',
  keywords: ['semver', '版本区间', '^', '~', 'npm'],
  icon: 'layers',
  color: '#4338ca',
  order: 547,
}