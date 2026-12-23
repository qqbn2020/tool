import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'parquet-preview',
  name: 'Parquet 预览（本地解析）',
  category: '开发',
  description: '自研 Parquet 读取器：解析 Thrift 元数据、Snappy/GZIP 解压、字典编码解码，表格预览前 200 行并可导出 CSV',
  keywords: ['parquet', 'preview', 'snappy', '数据预览', 'CSV', 'pyarrow', '大数据'],
  icon: 'database',
  color: '#7c3aed',
  order: 1095,
}
