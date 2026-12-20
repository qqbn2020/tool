import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'au-waveform',
  name: '音频波形数据导出',
  category: '音视频',
  description: '计算音频的 RMS 与峰值信息，输出为可复制的文本摘要。',
  keywords: ["波形","RMS","音频","分析"],
  icon: 'chart',
  color: '#8b5cf6',
  order: 861,
}
