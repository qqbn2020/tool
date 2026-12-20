import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'hex-dump',
  name: '十六进制查看器',
  category: '编码',
  description: '文本转标准 hex dump（偏移 + 16 字节十六进制 + ASCII 列），也能把十六进制还原成文本',
  keywords: ['hex', '十六进制', 'dump', '二进制查看', '调试'],
  icon: 'terminal',
  color: '#0891b2',
  order: 201,
}
