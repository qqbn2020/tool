import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'toml-json',
  name: 'TOML ↔ JSON 转换',
  category: '开发',
  description: 'TOML 与 JSON 双向互转，支持表、表数组、内联表、多行字符串与各进制整数',
  keywords: ['toml', 'json', 'cargo', '配置', '转换'],
  icon: 'exchange',
  color: '#a855f7',
  order: 311,
}
