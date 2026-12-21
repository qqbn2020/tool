import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'excel-gen',
  name: '表格生成 Excel',
  category: '文本',
  description: '把 CSV / TSV 文本生成 .xlsx 工作簿，可指定工作表名与首行表头；本地生成不上传',
  keywords: ['excel', 'xlsx', 'csv 转 excel', '生成表格'],
  icon: 'table',
  color: '#10b981',
  order: 907,
}
