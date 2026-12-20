import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'keycode',
  name: '键盘键码对照',
  category: '开发',
  description: '按下任意键，实时显示 event.key、event.code、keyCode、which 与修饰键状态，写快捷键逻辑不再靠猜',
  keywords: ['keycode', '键盘', 'keydown', '快捷键', 'event.code'],
  icon: 'command',
  color: '#7c3aed',
  order: 219,
}
