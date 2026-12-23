import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'websocket-capacity',
  name: 'WebSocket 长连接容量',
  category: '开发',
  description: '十万长连接要多少内存、多少文件句柄、多少带宽？顺带算出心跳流量与单机上限',
  keywords: ['websocket', '长连接', '文件句柄', '内存', '心跳', 'fd', '广播'],
  icon: 'link',
  color: '#0369a1',
  order: 1145,
}
