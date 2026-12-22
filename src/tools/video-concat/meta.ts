import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'video-concat',
  name: '视频合并',
  category: '音视频',
  description: '把多段视频按顺序拼成一个，规格不一致时自动统一尺寸与编码并重新编码，本地处理不上传',
  keywords: ['视频合并', '拼接视频', '合并 mp4', '多段合并', '剪辑'],
  icon: 'video',
  color: '#a855f7',
  order: 923,
}
