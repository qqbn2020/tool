import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'secret-scan',
  name: '密钥泄漏扫描',
  category: '安全',
  description: '粘贴日志或代码片段，扫描 AWS 密钥、GitHub Token、私钥块、JWT、强口令赋值与高熵字符串，提交前自查',
  keywords: ['密钥', '泄漏', 'secret', 'token', '提交前检查'],
  icon: 'fingerprint',
  color: '#dc2626',
  order: 210,
}
