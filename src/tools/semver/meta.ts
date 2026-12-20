import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'semver',
  name: '语义化版本比较',
  category: '开发',
  description: '解析 major.minor.patch 与预发布标识，比较两个版本大小，并按 ^ ~ >= 等范围判断是否满足',
  keywords: ['semver', '版本号', '比较版本', '依赖范围', 'npm'],
  icon: 'bolt',
  color: '#7c3aed',
  order: 167,
}
