import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'upload-size-budget',
  name: '上传体积预算体检',
  category: '开发',
  description: '对比 nginx / PHP / 框架各层上传限制，找出真正卡住你的那一层',
  keywords: ['上传', 'upload', 'client_max_body_size', 'post_max_size', 'upload_max_filesize', 'memory_limit', '分片上传', '413', '文件大小'],
  icon: 'upload',
  color: '#c2410c',
  order: 1153,
}


