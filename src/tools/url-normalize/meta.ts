import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'url-normalize',
  name: 'URL 清理与规范化',
  category: '开发',
  description: '一键去掉 utm 与追踪参数、hash、多余斜杠与默认端口，统一大小写，输出干净可分享的链接',
  keywords: ['url', 'utm', '追踪参数', '清理', '规范化'],
  icon: 'link',
  color: '#0284c7',
  order: 233,
}
