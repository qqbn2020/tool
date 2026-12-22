import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'barcode-gen',
  name: '条形码生成',
  category: '图片',
  description: '生成 CODE128 / EAN13 / UPC / CODE39 等条形码并导出 PNG，可调尺寸与显示文字',
  keywords: ['条形码', 'barcode', 'code128', 'ean13', '商品码', '二维码'],
  icon: 'hashtag',
  color: '#3b82f6',
  order: 931,
}
