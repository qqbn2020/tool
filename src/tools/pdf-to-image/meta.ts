import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'pdf-to-image',
  name: 'PDF 转图片',
  category: '图片',
  description: '把 PDF 每页按指定清晰度渲染成 PNG / JPG，可逐页下载或打包成 ZIP，本地处理不上传',
  keywords: ['pdf', 'pdf 转图片', '转 png', '转 jpg', 'pdf 截图', '导出图片'],
  icon: 'image',
  color: '#f43f5e',
  order: 915,
}
