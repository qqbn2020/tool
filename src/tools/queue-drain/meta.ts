import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'queue-drain',
  name: '队列积压清空推算',
  category: '开发',
  description: '给出现在积压、生产与消费速率，算出多久清空、需要几个消费者、以及目标时间内能否清零',
  keywords: ['队列', 'queue', '积压', 'backlog', '消费者', 'redis', 'rabbitmq', 'kafka'],
  icon: 'layers',
  color: '#7c3aed',
  order: 1128,
}
