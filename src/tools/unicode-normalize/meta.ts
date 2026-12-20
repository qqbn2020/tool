import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'unicode-normalize',
  name: 'Unicode 归一化',
  category: '编码',
  description: '对比 NFC / NFD / NFKC / NFKD 四种形式，查码点差异，解决「看着一样却判不相等」的问题',
  keywords: ['unicode', 'nfc', 'nfd', 'nfkc', '归一化', '全角'],
  icon: 'font',
  color: '#0e7490',
  order: 226,
}
