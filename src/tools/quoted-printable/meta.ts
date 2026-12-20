import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'quoted-printable',
  name: 'Quoted-Printable 编解码',
  category: '编码',
  description: '邮件常用的 QP 编码与解码，按 76 字符软换行，处理 =XX 与行尾空格',
  keywords: ['quoted-printable', 'qp', '邮件编码', 'mime', '软换行'],
  icon: 'quote',
  color: '#0f766e',
  order: 352,
}
