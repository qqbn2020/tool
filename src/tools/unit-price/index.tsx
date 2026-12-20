import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'p1', label: '商品1 价格', def: '30' },
  { key: 'q1', label: '商品1 数量', def: '500', unit: 'g' },
  { key: 'p2', label: '商品2 价格', def: '45' },
  { key: 'q2', label: '商品2 数量', def: '1', unit: 'kg' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const u1 = v.q1 > 0 ? v.p1 / v.q1 : 0
      const u2 = v.q2 > 0 ? v.p2 / v.q2 : 0
      const winner = u1 < u2 ? '商品1' : u2 < u1 ? '商品2' : '相同'
      return {
        rows: [['商品1 单价', f2(u1)], ['商品2 单价', f2(u2)], ['更划算', winner]],
        chips: [winner],
        notes: '注意统一数量单位(如都换算为克或千克)后再比较。',
      }
    }

export default function Tool() {
  return <CalcTool description='按单位价格对比不同规格商品哪个更划算。' fields={fields} compute={compute} />
}
