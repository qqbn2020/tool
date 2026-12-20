import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'rot47',
  name: 'ROT47 编解码',
  category: '编码',
  description: '对可打印 ASCII（33-126）做 47 位轮转，编码与解码是同一操作。',
  keywords: ['ROT47', '轮转', '编码', 'ASCII'],
  icon: 'rotate',
  color: '#7c2d12',
  order: 540,
}