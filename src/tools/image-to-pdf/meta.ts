import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'image-to-pdf',
  name: '图片转 PDF',
  category: '图片',
  description: '把多张 JPG / PNG 图片按顺序合成一个 PDF，可选 A4 或按图片尺寸，本地生成不上传',
  keywords: ['图片转 pdf', 'jpg 转 pdf', '多图合并', '扫描件', 'pdf 生成'],
  icon: 'file',
  color: '#0ea5e9',
  order: 919,
}
