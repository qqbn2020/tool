import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'php-serialize',
  name: 'PHP serialize 互转',
  category: '开发',
  description: 'PHP serialize 字符串与 JSON 双向互转，支持数组、对象、N、b、i、d、s、O、E，字符串长度按 UTF-8 字节计算',
  keywords: ['php', 'serialize', 'unserialize', 'JSON', '序列化', '反序列化', 'session'],
  icon: 'code',
  color: '#7e57c2',
  order: 1096,
}
