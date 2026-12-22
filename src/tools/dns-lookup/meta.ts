import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'dns-lookup',
  name: 'DNS 记录查询',
  category: '开发',
  description: '查询域名的 A / AAAA / MX / TXT / NS / CNAME 等 DNS 记录；走公共 DoH 接口（优先阿里 DNS，失败切换 Cloudflare / Google），查询的域名会发给对应服务商',
  keywords: ['dns', '域名解析', 'a 记录', 'mx', 'txt', 'nslookup'],
  icon: 'sitemap',
  color: '#06b6d4',
  order: 909,
}
