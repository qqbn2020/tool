import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'curl',
  name: 'curl 转代码',
  category: '开发',
  description: '粘贴浏览器复制出来的 curl 命令，一键生成 fetch、axios、PHP cURL、Python requests 代码',
  keywords: ['curl', 'fetch', 'axios', 'php', 'python', 'requests', '请求', '抓包'],
  icon: 'terminal',
  color: '#16a34a',
  order: 40,
}
