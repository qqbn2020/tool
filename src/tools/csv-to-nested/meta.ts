import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'csv-to-nested',
  name: 'CSV 转多维结构',
  category: '开发',
  description: '表头写成 user.name、tags[0] 这类路径即可把扁平的 CSV 展开成嵌套 JSON，也可按某列分组或作键',
  keywords: ['CSV', '嵌套', '多维', 'JSON', '分组', '展开', '数据转换'],
  icon: 'layers',
  color: '#0f9d58',
  order: 1098,
}
