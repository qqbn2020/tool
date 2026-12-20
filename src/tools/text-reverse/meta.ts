import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'text-reverse',
  name: '文本倒序',
  category: '文本',
  description: '整段、逐行、逐词或每行独立倒序，正确处理 emoji 与代理对，不会把汉字拆坏',
  keywords: ['倒序', '反转', 'reverse', '回文', '镜像'],
  icon: 'exchange',
  color: '#0891b2',
  order: 213,
}
