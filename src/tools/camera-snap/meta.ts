import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'camera-snap',
  name: '摄像头拍照',
  category: '图片',
  description: '调用本机摄像头拍照，支持倒计时、镜像与多档分辨率，拍完直接下载 PNG',
  keywords: ['拍照', '摄像头', 'getusermedia', '自拍', '证件照', '相机'],
  icon: 'image',
  color: '#0ea5e9',
  order: 943,
}
