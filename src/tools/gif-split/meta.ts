import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'gif-split',
  name: '动图拆帧器',
  category: '图片',
  description: '把 GIF、APNG、动态 WebP 逐帧拆成 PNG，可单张下载或打包成 ZIP，本地解析不上传',
  keywords: ['动图','gif','拆帧','帧提取','图片','动画'],
  icon: 'image',
  color: '#f43f5e',
  order: 1050,
}
