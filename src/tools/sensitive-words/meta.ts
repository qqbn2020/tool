import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'sensitive-words',
  name: '敏感词检测',
  category: '文本',
  description: '用自定义词表扫描文本里的敏感词，标出位置并统计，可一键替换成星号，纯本地运行',
  keywords: ['敏感词', '违禁词', '内容审核', '替换', '广告法', '词表'],
  icon: 'shield',
  color: '#dc2626',
  order: 934,
}
