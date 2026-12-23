import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'har-inspect',
  name: 'HAR 抓包分析',
  category: '开发',
  description: '解析浏览器导出的 .har：按域名统计请求数、体积与耗时，找出最慢和报错的请求，并导出为 cURL',
  keywords: ['har', '抓包', 'network', '性能', 'curl', 'devtools'],
  icon: 'filter',
  color: '#0891b2',
  order: 1110,
}
