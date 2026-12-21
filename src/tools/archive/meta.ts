import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'archive',
  name: '文件压缩与解压',
  category: '编码',
  description: '把多个文件打包成 ZIP，或解压 ZIP 查看并下载其中文件；纯浏览器本地处理，不上传',
  keywords: ['zip', '压缩', '解压', '打包', 'archive'],
  icon: 'folder',
  color: '#8b5cf6',
  order: 903,
}
