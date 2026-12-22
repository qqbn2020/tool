import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'ocr-batch',
  name: '批量 OCR 识别',
  category: '图片',
  description: '一次上传多张图片（含扫描件、截图）批量识别文字，逐张显示并打包成 TXT / ZIP 下载',
  keywords: ['ocr', '批量识别', '图片转文字', '文字识别', '扫描件'],
  icon: 'search',
  color: '#0ea5e9',
  order: 951,
}
