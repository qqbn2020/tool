import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'crc',
  name: '校验和与 CRC',
  category: '开发',
  description: '输入文本或十六进制字节，一次算出 CRC-8/16/32、Adler-32、Fletcher-16 与字节校验和',
  keywords: ['crc', 'crc32', '校验和', 'adler32', 'fletcher', '校验', '数据完整性'],
  icon: 'shield',
  color: '#06b6d4',
  order: 113,
}
