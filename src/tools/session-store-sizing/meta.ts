import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'session-store-sizing',
  name: '会话存储容量测算',
  category: '开发',
  description: '按在线会话数与 TTL 估算 Redis 会话内存、maxmemory 与分片数',
  keywords: ['session', '会话', 'redis', '内存', '容量', 'maxmemory', '分片', 'ttl', 'session存储'],
  icon: 'database',
  color: '#0f766e',
  order: 1152,
}


