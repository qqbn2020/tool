import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'gitignore',
  name: '.gitignore 生成器',
  category: '开发',
  description: '勾选技术栈一键生成 .gitignore，覆盖 Node、PHP、Python、Go 与系统临时文件',
  keywords: ['gitignore', 'git', '忽略文件', '模板'],
  icon: 'folder',
  color: '#1d4ed8',
  order: 90,
}
