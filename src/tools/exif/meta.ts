import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'exif',
  name: '图片 EXIF 读取',
  category: '图片',
  description: '本地解析 JPEG 的 EXIF：相机型号、拍摄时间、光圈快门 ISO、方向与 GPS 坐标，图片不上传',
  keywords: ['exif', '拍照参数', 'gps', '相机', '图片信息', '元数据'],
  icon: 'image',
  color: '#f43f5e',
  order: 133,
}
