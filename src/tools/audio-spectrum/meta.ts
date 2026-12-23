import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'audio-spectrum',
  name: '音频频谱可视化',
  category: '音视频',
  description: '显示音频的频率分布柱状图与实时波形，支持本地音频与麦克风输入，可导出频谱 PNG',
  keywords: ['频谱','波形','fft','音频分析','spectrum','可视化'],
  icon: 'wave',
  color: '#0ea5e9',
  order: 1006,
}
