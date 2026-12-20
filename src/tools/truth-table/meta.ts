import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'truth-table',
  name: '布尔真值表',
  category: '数学',
  description: '输入布尔表达式（A & !B | C）自动列出全真值表，判定重言式 / 矛盾式并给出极小项列表',
  keywords: ['真值表', '布尔', '逻辑', '重言式', '离散数学'],
  icon: 'table',
  color: '#7c3aed',
  order: 175,
}
