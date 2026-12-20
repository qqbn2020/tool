import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'file-rename-batch',
  name: '批量重命名规则',
  category: '文本',
  description: '把文件名列表按前后缀、查找替换、序号补齐等规则批量改名，先看预览再复制规则去执行',
  keywords: ['重命名', '文件名', '批量', '序号', 'rename'],
  icon: 'file',
  color: '#a16207',
  order: 275,
}
