import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'password-hash-cost',
  name: '密码哈希成本参数',
  category: '安全',
  description: '按目标单次耗时估 bcrypt / Argon2id 的参数，算出能撑多少登录 QPS，并生成 PHP 配置代码',
  keywords: ['bcrypt', 'argon2', 'password_hash', '成本', 'cost', '密码', '哈希', 'php'],
  icon: 'lock',
  color: '#7c3aed',
  order: 1134,
}
