import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'text-diff-word',
  name: '逐词文本对比',
  category: '文本',
  description: '按词而不是按行对比两段文字，高亮改写、增删的词语，适合核对文案润色与论文修改',
  keywords: ['diff', '逐词对比', '文本比对', '改写', '文案'],
  icon: 'diff',
  color: '#b45309',
  order: 269,
}
