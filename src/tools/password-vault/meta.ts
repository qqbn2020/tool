import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'password-vault',
  name: '本地密码本',
  category: '安全',
  description: '用口令加密保存在浏览器本地的密码清单，AES-GCM 加密，可导出导入，不上传任何数据',
  keywords: ['密码本', '密码管理', '加密', 'AES', '本地存储', '账号'],
  icon: 'lock',
  color: '#0d9488',
  order: 949,
}
