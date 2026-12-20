import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'shamir-split',
  name: 'Shamir 秘密分享',
  category: '安全',
  description: '把口令拆成 n 份、任意 k 份即可还原，少于 k 份拿不到任何信息（GF(256) 实现）',
  keywords: ['shamir', '秘密分享', '门限', '分片', 'gf256'],
  icon: 'key',
  color: '#065f46',
  order: 374,
}
