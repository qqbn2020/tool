import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'isbn',
  name: 'ISBN / ISSN 校验',
  category: '编码',
  description: '校验 ISBN-10、ISBN-13 与 ISSN 校验位，ISBN-10 与 13 互转，并提示前缀与注册组',
  keywords: ['isbn', 'issn', '书号', '校验位', 'isbn13'],
  icon: 'hashtag',
  color: '#0e7490',
  order: 231,
}
