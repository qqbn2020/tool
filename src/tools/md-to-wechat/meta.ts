import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'md-to-wechat',
  name: 'Markdown 转公众号 HTML',
  category: '文本',
  description: '把 Markdown 转成带内联样式的 HTML，直接粘进公众号编辑器不掉样式，支持代码块、表格、引用与三套配色',
  keywords: ['markdown', '公众号', '微信', '内联样式', 'html', '排版'],
  icon: 'font',
  color: '#07c160',
  order: 1105,
}
