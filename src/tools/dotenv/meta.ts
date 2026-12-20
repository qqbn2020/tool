import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'dotenv',
  name: '.env 解析',
  category: '开发',
  description: '把 .env 配置解析成 JSON 表：处理 export 前缀、引号、行内注释与转义，顺手指出重复键',
  keywords: ['dotenv', '.env', '环境变量', '配置', 'json'],
  icon: 'file',
  color: '#0891b2',
  order: 168,
}
