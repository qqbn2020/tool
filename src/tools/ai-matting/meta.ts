import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'ai-matting',
  name: 'AI 抠图',
  category: '图片',
  description: '用浏览器内运行的 AI 模型去除图片背景，导出透明 PNG；首次使用需联网下载模型，图片不上传服务器',
  keywords: ['抠图', '去背景', '背景移除', 'matting', 'u2net'],
  icon: 'wand',
  color: '#f43f5e',
  order: 908,
}
