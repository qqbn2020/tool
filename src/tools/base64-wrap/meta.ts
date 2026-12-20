import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'base64-wrap',
  name: 'Base64 折行处理',
  category: '编码',
  description: '把 Base64 按 64 / 76 字符折行，或去掉换行拼回单行，适配合规文本与邮件',
  keywords: ['base64', '折行', 'pem', '邮件'],
  icon: 'file',
  color: '#334155',
  order: 440,
}
