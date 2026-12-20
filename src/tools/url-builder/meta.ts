import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'url-builder',
  name: 'URL 查询参数构造',
  category: '开发',
  description: '按 key=value 一行一个拼出带查询串的 URL，可选排序、编码与重复键处理，并给出各段解析',
  keywords: ['url', '查询参数', 'query string', '拼接', 'encode'],
  icon: 'link',
  color: '#06b6d4',
  order: 179,
}
