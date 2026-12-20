import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'signed-url',
  name: '签名 URL 生成',
  category: '安全',
  description: '按参数排序拼接后用 HMAC 签名，生成带过期时间的带签链接，可验证',
  keywords: ['hmac', '签名', 'url', '鉴权'],
  icon: 'link',
  color: '#0369a1',
  order: 417,
}
