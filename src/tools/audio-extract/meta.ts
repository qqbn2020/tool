import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'audio-extract',
  name: '视频提取音频',
  category: '音视频',
  description: '从视频里提取音轨，导出 MP3 / AAC / WAV / FLAC，可调比特率，本地处理不上传',
  keywords: ['提取音频', '视频转音频', 'mp3', '分离音轨', 'wav', 'flac'],
  icon: 'music',
  color: '#8b5cf6',
  order: 922,
}
