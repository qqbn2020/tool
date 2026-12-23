import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'gantt-chart',
  name: '甘特图生成器',
  category: '开发',
  description: '粘贴任务清单（任务名、开始、结束、分组）自动排出甘特图，支持导出 SVG / PNG，可直接放进周报',
  keywords: ['甘特图', '进度', '排期', '项目计划', 'gantt', '时间线'],
  icon: 'chart',
  color: '#2563eb',
  order: 1071,
}
