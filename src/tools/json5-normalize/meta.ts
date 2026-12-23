import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'json5-normalize',
  name: 'JSON5 / JSONC 转标准 JSON',
  category: '开发',
  description: '带注释、单引号、尾逗号、裸 key、十六进制、NaN 的 JSON 转成严格 JSON，并列出每处改写',
  keywords: ['json5', 'jsonc', '注释', '尾逗号', '宽松json', '规范化'],
  icon: 'braces',
  color: '#ea580c',
  order: 1116,
}
