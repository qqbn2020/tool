import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'nanoid',
  name: 'NanoID 生成',
  category: '开发',
  description: '用 crypto 随机生成 21 位 URL 安全 ID，可自定义长度与字符表，短链接与短主键都够用',
  keywords: ['nanoid', '随机 id', '短 id', '主键', 'token'],
  icon: 'fingerprint',
  color: '#0284c7',
  order: 173,
}
