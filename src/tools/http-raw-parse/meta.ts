import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'http-raw-parse',
  name: '原始 HTTP 报文解析',
  category: '开发',
  description: '粘贴 DevTools 里的原始请求/响应报文，拆出方法、路径、查询参数、请求头、Cookie、表单，并生成 curl 与 fetch',
  keywords: ['http', '原始报文', 'devtools', '抓包', 'curl', 'fetch', '请求头'],
  icon: 'link',
  color: '#0d9488',
  order: 1117,
}
