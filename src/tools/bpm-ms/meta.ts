import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'bpm-ms',
  name: 'BPM 与延迟换算',
  category: '时间',
  description: '按 BPM 算出四分/八分/十六分音符的毫秒时值、附点与三连音延迟，做音乐、动效与节拍同步用',
  keywords: ['bpm', '节拍', '延迟', 'delay', '音乐', '毫秒'],
  icon: 'clock',
  color: '#db2777',
  order: 261,
}
