import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2, pct } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'cost', label: '成本', def: '60', unit: '元' },
  { key: 'price', label: '售价', def: '100', unit: '元' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const profit = v.price - v.cost
      const gross = v.price > 0 ? profit / v.price : 0
      const markup = v.cost > 0 ? profit / v.cost : 0
      return {
        rows: [
          ['毛利', f2(profit)], ['毛利率', pct(gross, 2)], ['加价率', pct(markup, 2)],
          ['保本售价', f2(v.cost)],
        ],
        chips: [`毛利率 ${pct(gross, 1)}`],
        notes: '毛利率=毛利/售价，加价率=毛利/成本，两者不同。',
      }
    }

export default function Tool() {
  return <CalcTool description='成本、售价、毛利率、加价率之间互算。' fields={fields} compute={compute} />
}
