import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'url-query-nested',
  name: '嵌套查询串 ⇄ JSON',
  category: '编码',
  description: '把 a[0][b]=1、a.b.0=1、items[][id]=2 这类嵌套查询串还原成 JSON，也能反向拍平成查询串',
  keywords: ['query', '查询串', '嵌套', 'qs', 'url', '参数', '数组'],
  icon: 'exchange',
  color: '#7c3aed',
  order: 1118,
}
