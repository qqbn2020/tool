import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'barcode-decode',
  name: '条形码识别',
  category: '图片',
  description: '识别图片中的 EAN-13、EAN-8、UPC-A、Code39 一维条码，自动校验校验位并显示扫描位置',
  keywords: ['条形码', '条码', '扫码', 'EAN-13', 'UPC', 'Code39', 'barcode'],
  icon: 'search',
  color: '#334155',
  order: 1067,
}
