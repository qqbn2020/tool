import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'object-detect',
  name: '人脸 / 目标候选检测',
  category: '图片',
  description: '不加载模型的人脸与显著区域检测：优先用系统 FaceDetector，回退到肤色连通域、颜色显著性分块，输出标注框与坐标',
  keywords: ['人脸检测', '目标检测', '标注框', '显著区域', 'face', 'bbox', '打码前处理'],
  icon: 'search',
  color: '#dc2626',
  order: 1091,
}
