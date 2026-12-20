import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'hashcat-mask',
  name: 'hashcat 掩码生成',
  category: '安全',
  description: '按字符集与长度生成 hashcat 掩码表达式，并估算搜索空间大小。',
  keywords: ['hashcat', '掩码', '爆破', '字典', '密码'],
  icon: 'key',
  color: '#4338ca',
  order: 560,
}