import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'charset',
  name: 'GBK / UTF-8 编码转换',
  category: '编码',
  description: '中文文本与 GBK 字节互转，输出十六进制与百分号编码，并对比 UTF-8 字节用于排查乱码',
  keywords: ['gbk', 'gb2312', 'utf-8', '乱码', '编码', '字节', 'hex', '百分号'],
  icon: 'exchange',
  color: '#8b5cf6',
  order: 32,
}
