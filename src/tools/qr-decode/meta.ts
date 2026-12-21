import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'qr-decode',
  name: '二维码识别',
  category: '编码',
  description: '从图片中识别二维码内容，支持上传与拖拽，本地解析不上传；可复制解码结果',
  keywords: ['二维码识别', '扫码', '解码', 'qr decode', '读取二维码'],
  icon: 'search',
  color: '#8b5cf6',
  order: 900,
}
