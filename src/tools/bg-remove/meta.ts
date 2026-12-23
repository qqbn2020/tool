import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'bg-remove',
  name: '一键抠图（背景去除）',
  category: '图片',
  description: '纯本地算法从边缘背景色出发展开连通域，抠出主体并输出透明 PNG，不上传图片也不下载模型',
  keywords: ['抠图', '去背景', '透明底', '背景移除', 'PNG', '证件照', '商品图'],
  icon: 'image',
  color: '#0f766e',
  order: 1089,
}
