import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'image-target-size',
  name: '指定体积压缩',
  category: '图片',
  description: '把图片压到指定 KB 大小以内，自动二分搜索质量与尺寸，适合上传限制 200KB / 1MB 的场景',
  keywords: ['压缩', '指定大小', 'KB', '体积', '上传限制', '压缩到'],
  icon: 'compress',
  color: '#16a34a',
  order: 1069,
}
