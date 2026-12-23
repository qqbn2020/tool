import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'jwt-verify',
  name: 'JWT 验签（HS/RS/PS/ES）',
  category: '安全',
  description: '用密钥、PEM 公钥或 JWK 在本地校验 JWT 签名，支持 HS256/384/512 与 RS/PS/ES 系列，算法不信任 token 头',
  keywords: ['jwt', '验签', 'rs256', 'es256', 'jwk', 'pem', '签名校验'],
  icon: 'shield',
  color: '#0f766e',
  order: 1101,
}
