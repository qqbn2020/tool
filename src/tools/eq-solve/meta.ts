import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'eq-solve',
  name: '方程求解',
  category: '数学',
  description: '一元一次、一元二次精确求根（含复根与韦达定理），也可以写任意 f(x)=0 在区间内数值扫描求全部实根',
  keywords: ['方程', '求解', '根', '二次方程', '判别式', '数值', '零点'],
  icon: 'calculator',
  color: '#7c3aed',
  order: 107,
}
