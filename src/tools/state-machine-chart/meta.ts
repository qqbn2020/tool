import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'state-machine-chart',
  name: '状态机图生成器',
  category: '开发',
  description: '一行一条「状态A > 状态B : 事件」的流转规则，自动环形排布出状态机图，写订单/工单文档直接抓图',
  keywords: ['状态机', '状态流转', '状态图', '订单状态', '工单', '图表'],
  icon: 'exchange',
  color: '#6d28d9',
  order: 1085,
}
