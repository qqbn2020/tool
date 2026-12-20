import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'unified-diff',
  name: '统一 diff 生成',
  category: '文本',
  description: '两段文本按行比较，生成可直接使用的 unified diff（含 @@ 块与上下文行）',
  keywords: ['diff', 'unified', 'patch', '补丁', '对比'],
  icon: 'diff',
  color: '#4b5563',
  order: 349,
}
