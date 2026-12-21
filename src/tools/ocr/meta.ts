import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'ocr',
  name: '图片文字识别（OCR）',
  category: '图片',
  description: '识别图片中的中文与英文文字并一键复制；首次使用需联网下载识别引擎与语言包，图片在浏览器本地处理',
  keywords: ['ocr', '文字识别', '图片转文字', '截图识字', 'tesseract'],
  icon: 'font',
  color: '#f43f5e',
  order: 902,
}
