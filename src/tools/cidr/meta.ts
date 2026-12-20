import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'cidr',
  name: 'IP / 子网计算',
  category: '开发',
  description: '输入 IPv4 地址与掩码，算出网络地址、广播地址、可用主机范围与地址数量，附二进制对照',
  keywords: ['ip', 'cidr', '子网', '掩码', '网段', '子网划分', 'ipv4', 'netmask'],
  icon: 'layers',
  color: '#0ea5e9',
  order: 41,
}
