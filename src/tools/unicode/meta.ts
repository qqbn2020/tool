import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'unicode',
  name: 'Unicode 转义 / 还原',
  category: '编码',
  description: '中英文与 emoji 转 \\u 转义序列，或还原转义文本，并查看字符码点与 UTF-8 编码',
  keywords: ['unicode', '转义', '编码', 'emoji', '码点', 'utf-8'],
  icon: 'quote',
  color: '#a855f7',
  order: 24,
}
