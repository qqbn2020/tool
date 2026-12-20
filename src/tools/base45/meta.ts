import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'base45',
  name: 'Base45 编解码',
  category: '编码',
  description: '二维码常用的 Base45（RFC 9285）：比 Base64 更适合字母数字，体积还小三分之一',
  keywords: ['base45', 'rfc9285', '二维码', '编码', 'eu dcc'],
  icon: 'hashtag',
  color: '#0891b2',
  order: 152,
}
