import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'utf16-convert',
  name: 'UTF-16 / 码点转义',
  category: '编码',
  description: '文本与 \\uXXXX、\\u{1F600}、UTF-16 / UTF-32 字节序列互转，正确处理代理对',
  keywords: ['utf16', 'utf32', '转义', '代理对', '码点'],
  icon: 'code',
  color: '#7e22ce',
  order: 351,
}
