import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'file-hash',
  name: '文件哈希校验',
  category: '安全',
  description: '拖入文件即算 SHA-1 / SHA-256 / SHA-512 与 CRC32，用于校验下载包、比对发布产物',
  keywords: ['哈希', 'sha256', 'sha512', 'crc32', '文件校验'],
  icon: 'shield',
  color: '#15803d',
  order: 186,
}
