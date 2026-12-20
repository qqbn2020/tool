import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'csp-gen',
  name: 'CSP 内容安全策略生成',
  category: '安全',
  description: '按需勾选脚本、样式、图片、连接来源，生成 Content-Security-Policy 头与 meta 标签，附各指令含义与常见报错处理',
  keywords: ['csp', '内容安全策略', 'xss', '安全头', 'content-security-policy'],
  icon: 'shield',
  color: '#b91c1c',
  order: 264,
}
