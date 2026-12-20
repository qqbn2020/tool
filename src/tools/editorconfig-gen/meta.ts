import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'editorconfig-gen',
  name: '.editorconfig 生成',
  category: '开发',
  description: '统一缩进、换行符与文件末尾换行，生成 .editorconfig 并内置 Markdown、Makefile 等特殊覆盖规则',
  keywords: ['editorconfig', '缩进', '换行', '编码规范', '编辑器'],
  icon: 'edit',
  color: '#0f766e',
  order: 298,
}
