import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'json-merge',
  name: 'JSON 深度合并',
  category: '开发',
  description: '两份 JSON 按深合并，可切换数组是覆盖还是追加，标出冲突键，适合合并配置与补丁',
  keywords: ['json', '合并', 'merge', '深度合并', '配置合并'],
  icon: 'layers',
  color: '#0284c7',
  order: 187,
}
