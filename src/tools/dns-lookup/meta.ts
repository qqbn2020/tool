import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'dns-lookup',
  name: 'DNS 记录查询',
  category: '开发',
  description: '查询域名的 A / AAAA / MX / TXT / NS / CNAME 等 DNS 记录；通过 Cloudflare DoH 公共接口，查询的域名会发给 Cloudflare',
  keywords: ['dns', '域名解析', 'a 记录', 'mx', 'txt', 'nslookup'],
  icon: 'sitemap',
  color: '#06b6d4',
  order: 909,
}
