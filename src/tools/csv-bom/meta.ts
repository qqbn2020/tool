import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'csv-bom',
  name: 'CSV 追加 BOM 工具',
  category: '开发',
  description: '为 CSV 内容添加 UTF-8 BOM，避免 Excel 打开乱码。',
  keywords: ["CSV","BOM","UTF-8","Excel"],
  icon: 'file',
  color: '#06b6d4',
  order: 712,
}
