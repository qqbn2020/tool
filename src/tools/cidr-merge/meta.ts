import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'cidr-merge',
  name: 'IP 段合并与展开',
  category: '开发',
  description: '把多行 CIDR / IP 区间解析后合并去重，输出最小 CIDR 列表；也可展开成起止地址',
  keywords: ['cidr', 'ip 段', '合并', '去重', '网段', 'ipv4'],
  icon: 'sitemap',
  color: '#0284c7',
  order: 181,
}
