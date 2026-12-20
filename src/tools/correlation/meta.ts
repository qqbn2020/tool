import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'correlation',
  name: '相关性矩阵',
  category: '数学',
  description: '粘贴多列数据，一键算出 Pearson 或 Spearman 相关系数矩阵，并高亮最强相关组合',
  keywords: ['相关', 'pearson', 'spearman', '相关系数', '矩阵', '散点', '统计'],
  icon: 'table',
  color: '#6366f1',
  order: 109,
}
