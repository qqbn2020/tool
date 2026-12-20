import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'hill',
  name: 'Hill 密码',
  category: '安全',
  description: '2×2 / 3×3 矩阵 Hill 密码加密解密，校验行列式与模 26 可逆性，自动补 X 对齐分组',
  keywords: ['hill', '希尔密码', '矩阵加密', '古典密码', '模26'],
  icon: 'lock',
  color: '#0f766e',
  order: 159,
}
