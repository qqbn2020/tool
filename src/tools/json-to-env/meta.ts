import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'json-to-env',
  name: 'JSON 转 .env',
  category: '开发',
  description: '把配置 JSON 拍平成 KEY=VALUE 的 .env，自动加引号、识别布尔与空值，也能反解回 JSON',
  keywords: ['env', 'dotenv', 'json', '配置', '扁平化'],
  icon: 'terminal',
  color: '#0f766e',
  order: 222,
}
