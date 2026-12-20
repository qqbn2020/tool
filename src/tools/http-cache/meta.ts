import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'http-cache',
  name: 'HTTP 缓存头生成',
  category: '开发',
  description: '按资源类型生成 Cache-Control、ETag、Expires 等缓存头，并解释「强缓存 / 协商缓存」到底该怎么配',
  keywords: ['cache-control', 'etag', 'expires', '缓存', 'http 头'],
  icon: 'exchange',
  color: '#0f766e',
  order: 263,
}
