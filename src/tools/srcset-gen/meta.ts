import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'srcset-gen',
  name: '响应式图片 srcset',
  category: '开发',
  description: '按基准宽度与倍率生成 srcset / sizes / picture 代码，含 WebP 回退',
  keywords: ['srcset', 'picture', '响应式', '图片'],
  icon: 'image',
  color: '#0e7490',
  order: 422,
}
