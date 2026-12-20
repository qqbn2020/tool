import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'unicode-char',
  name: '字符编码详情',
  category: '编码',
  description: '查每个字符的码点、UTF-8 字节、UTF-16 单元与 HTML / JS 转义写法，排查乱码与不可见字符',
  keywords: ['unicode', '码点', 'utf-8', 'utf-16', '转义', '字符'],
  icon: 'hashtag',
  color: '#7c3aed',
  order: 306,
}
