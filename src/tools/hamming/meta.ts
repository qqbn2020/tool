import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'hamming',
  name: '汉明码',
  category: '编码',
  description: '汉明 (7,4) 编码与单比特纠错：文本转校验码，或把收到的 7 位码字自动定位并修正错误位',
  keywords: ['汉明码', 'hamming', '纠错', '校验位', '编码理论'],
  icon: 'check',
  color: '#0891b2',
  order: 138,
}
