import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'dehyphenate',
  name: '断行合并修复',
  category: '文本',
  description: '合并 PDF / OCR 复制产生的硬换行，修复行尾连字符与句中断行。',
  keywords: ['断行', '连字符', 'PDF复制', '合并行', 'dehyphenate'],
  icon: 'bars',
  color: '#475569',
  order: 530,
}