import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'hash-identify',
  name: '哈希类型识别',
  category: '安全',
  description: '按长度与字符集猜出常见的 MD5 / SHA / bcrypt / NTLM / CRC32 等哈希类型，附熵与强度提示',
  keywords: ['hash', '哈希识别', 'md5', 'sha256', 'bcrypt'],
  icon: 'fingerprint',
  color: '#334155',
  order: 281,
}
