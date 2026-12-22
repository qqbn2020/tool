import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'audio-denoise',
  name: '音频降噪',
  category: '音视频',
  description: '用 FFT 降噪滤掉稳态底噪（风声、电流声、空调声），可调强度与音量归一化',
  keywords: ['降噪', '去噪', '底噪', '录音清理', 'afftdn', '人声'],
  icon: 'wave',
  color: '#06b6d4',
  order: 925,
}
