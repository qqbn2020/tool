import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'subtitle-clean',
  name: '字幕文本清洗',
  category: '文本',
  description: '去掉字幕时间码、序号与样式标签，合并断行并输出纯台词文本。',
  keywords: ['字幕', 'SRT', '时间码', '清洗', '台词'],
  icon: 'file',
  color: '#0e7490',
  order: 532,
}