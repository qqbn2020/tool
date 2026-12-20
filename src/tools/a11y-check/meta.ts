import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'a11y-check',
  name: 'HTML 无障碍检查',
  category: '开发',
  description: '粘贴 HTML 片段，静态检查图片 alt、链接文本、表单标签、标题层级、lang 与 tabindex 等常见无障碍问题',
  keywords: ['无障碍', 'a11y', 'alt', '对比度外的检查', '语义化'],
  icon: 'shield',
  color: '#0284c7',
  order: 207,
}
