import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'bech32',
  name: 'Bech32 地址解码',
  category: '编码',
  description: '校验 bech32 / bech32m 校验和，拆出 HRP、见证版本与程序，覆盖 bc1 / tb1 等隔离见证地址',
  keywords: ['bech32', 'bech32m', 'segwit', '比特币', 'address'],
  icon: 'bank',
  color: '#0f766e',
  order: 277,
}
