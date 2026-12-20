import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'shell-escape',
  name: 'Shell 命令转义',
  category: '开发',
  description: '把字符串安全转义成 Bash / PowerShell / 批处理可直接使用的形式。',
  keywords: ['shell', '转义', '引号', 'bash', '命令'],
  icon: 'terminal',
  color: '#1e40af',
  order: 567,
}