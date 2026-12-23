import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'sse-connection-sizing',
  name: 'SSE 长连接容量测算',
  category: '开发',
  description: '按在线数与心跳频率算出长连接占多少内存、进程与带宽',
  keywords: ['sse', 'server-sent events', '长连接', 'websocket', '心跳', 'keepalive', '并发连接', '事件推送'],
  icon: 'wave',
  color: '#0891b2',
  order: 1161,
}
