import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'dns-email-records',
  name: '邮件 DNS 记录生成',
  category: '安全',
  description: '按域名与选择器生成 SPF、DKIM、DMARC 与 MX 记录建议及检查要点',
  keywords: ['spf', 'dkim', 'dmarc', 'dns'],
  icon: 'shield',
  color: '#4f46e5',
  order: 418,
}
