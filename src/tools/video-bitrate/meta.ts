import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'video-bitrate',
  name: '视频码率与体积估算',
  category: '开发',
  description: '按分辨率、帧率、时长和编码估算视频文件大小，或按目标体积反推可用码率',
  keywords: ['视频', '码率', 'bitrate', '压制', '体积'],
  icon: 'chart',
  color: '#be123c',
  order: 313,
}
