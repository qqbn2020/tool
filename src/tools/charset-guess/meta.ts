import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'charset-guess',
  name: '乱码猜编码',
  category: '编码',
  description: '把字节流用 UTF-8 / GBK / Big5 / Shift_JIS 等多种编码试解，判断原文到底是哪种编码',
  keywords: ['乱码', '编码', 'gbk', 'utf-8', 'big5'],
  icon: 'search',
  color: '#0369a1',
  order: 318,
}
