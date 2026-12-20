import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'changelog-gen',
  name: 'CHANGELOG 生成',
  category: '开发',
  description: '把提交信息按类型归类，生成 Keep a Changelog 风格的版本记录。',
  keywords: ['CHANGELOG', '提交信息', '版本', '发布说明', 'git'],
  icon: 'list',
  color: '#78350f',
  order: 569,
}