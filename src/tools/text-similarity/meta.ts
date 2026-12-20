import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'text-similarity',
  name: '文本相似度',
  category: '文本',
  description: '用编辑距离、二元组 Jaccard 与词频余弦三种口径比较两段文本，判断是改写、抄袭还是完全不同',
  keywords: ['相似度', '编辑距离', 'jaccard', '余弦', '查重'],
  icon: 'diff',
  color: '#0e7490',
  order: 274,
}
