import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'barcode',
  name: '条码校验位',
  category: '编码',
  description: 'EAN-13 / EAN-8 / UPC-A / ISBN-10 / ISBN-13 校验位计算与验证，逐个数字给出加权过程',
  keywords: ['条码', 'ean13', 'upc', 'isbn', '校验位', 'gs1'],
  icon: 'hashtag',
  color: '#0e7490',
  order: 153,
}
