import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'excel-column',
  name: 'Excel 列号互转',
  category: '开发',
  description: '列号与字母互转（1↔A、702↔ZZ），解析 A1 引用与区域，批量换算并给出绝对引用写法',
  keywords: ['excel', '列号', 'a1', '单元格', '引用'],
  icon: 'table',
  color: '#0f766e',
  order: 232,
}
