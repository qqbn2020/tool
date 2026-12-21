import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'whois',
  name: 'WHOIS / SSL 证书查询',
  category: '开发',
  description: '查询域名 WHOIS 注册信息与 HTTPS 证书详情；基于公共 API，域名会发给第三方，服务不可用时给出降级提示',
  keywords: ['whois', '域名注册信息', 'ssl 证书', '证书查询'],
  icon: 'shield',
  color: '#06b6d4',
  order: 913,
}
