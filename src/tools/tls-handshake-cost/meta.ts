import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'tls-handshake-cost',
  name: 'TLS 握手成本测算',
  category: '开发',
  description: '按协议版本与复用率算出握手 RTT、CPU 开销与延迟影响',
  keywords: ['tls', 'https', '握手', 'handshake', 'rtt', 'tls1.3', '会话复用', 'ocsp', '延迟', '证书'],
  icon: 'shield',
  color: '#0e7490',
  order: 1156,
}


