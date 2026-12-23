import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'security-headers-audit',
  name: '响应头安全体检',
  category: '安全',
  description: '粘贴响应头，按 HSTS、CSP、X-Frame-Options、Referrer-Policy 等逐项打分，指出缺失与危险取值',
  keywords: ['安全头', 'csp', 'hsts', 'x-frame-options', 'referrer-policy', '体检', '渗透'],
  icon: 'shield',
  color: '#be123c',
  order: 1124,
}
