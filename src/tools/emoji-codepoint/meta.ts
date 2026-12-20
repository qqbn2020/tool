import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'emoji-codepoint',
  name: 'Emoji 码点拆解',
  category: '编码',
  description: '把一个 emoji 或任意字符拆成码点、UTF-8/UTF-16 字节与代理对，看清 ZWJ 组合与变体选择符',
  keywords: ['emoji', '码点', 'code point', 'utf-8', 'zwj', '代理对'],
  icon: 'braces',
  color: '#0e7490',
  order: 212,
}
