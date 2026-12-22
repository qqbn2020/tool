import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'yaml-format',
  name: 'YAML 格式化校验',
  category: '开发',
  description: '校验 YAML 语法并重新缩进排版，同时可转成 JSON，报错会指出行号与原因',
  keywords: ['yaml', 'yml', '格式化', '校验', 'k8s', 'docker compose'],
  icon: 'code',
  color: '#14b8a6',
  order: 928,
}
