import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'num-to-words',
  name: '数字转英文单词',
  category: '文本',
  description: '整数与小数转成英文读法（含 hundred / thousand / million 分组与 and、连字符规则），写合同与支票金额用得上',
  keywords: ['英文数字', '数字读法', 'number to words', '金额'],
  icon: 'font',
  color: '#0d9488',
  order: 198,
}
