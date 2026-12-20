import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'srt-shift',
  name: '字幕时间轴偏移',
  category: '时间',
  description: '给 SRT / VTT 字幕整体前后平移毫秒，或按倍速重算时间轴，保持格式与序号不变',
  keywords: ['srt', 'vtt', '字幕', '时间轴', '偏移', '倍速'],
  icon: 'clock',
  color: '#0891b2',
  order: 227,
}
