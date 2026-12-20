import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'ipv4-convert',
  name: 'IPv4 格式转换',
  category: '开发',
  description: 'IPv4 在点分、十进制整数、十六进制、二进制、八进制之间互转，并判定私有 / 回环 / 保留地址段',
  keywords: ['ipv4', 'ip 转整数', 'inet_aton', '点分十进制', '内网地址'],
  icon: 'sitemap',
  color: '#0284c7',
  order: 165,
}
