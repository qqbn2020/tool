import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'uuid-v5',
  name: 'UUID v5（命名空间）',
  category: '开发',
  description: '按 RFC 4122 用 SHA-1 生成基于命名空间的确定性 UUID，同一个名字永远得到同一个 ID',
  keywords: ['uuid', 'v5', '命名空间', 'sha1', '确定性 id'],
  icon: 'hashtag',
  color: '#7c3aed',
  order: 211,
}
