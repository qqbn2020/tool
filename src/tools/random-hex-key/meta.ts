import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'random-hex-key',
  name: '随机密钥生成',
  category: '安全',
  description: '批量生成十六进制密钥、盐与 IV，可选 128/192/256 位并附使用场景',
  keywords: ['密钥', 'iv', 'salt', '随机'],
  icon: 'key',
  color: '#0369a1',
  order: 432,
}
