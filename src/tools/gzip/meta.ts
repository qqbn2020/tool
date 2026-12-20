import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'gzip',
  name: '文本 gzip 压缩',
  category: '编码',
  description: '文本用浏览器原生 CompressionStream 压成 gzip 并转 Base64，也能反向解压还原',
  keywords: ['gzip', 'deflate', '压缩', '解压', 'base64', 'compressionstream'],
  icon: 'compress',
  color: '#7c3aed',
  order: 100,
}
