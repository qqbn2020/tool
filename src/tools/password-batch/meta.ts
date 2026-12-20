import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'password-batch',
  name: '批量密码生成',
  category: '安全',
  description: '用加密随机数批量生成强密码，可设字符集、长度与去重，一次导出多行',
  keywords: ['批量', '密码', '随机', '初始密码'],
  icon: 'key',
  color: '#0f766e',
  order: 420,
}
