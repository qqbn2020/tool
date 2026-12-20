import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2, pct, clamp } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'cost', label: '成本', def: '60', unit: '元' },
  { key: 'margin', label: '目标毛利率', def: '40', unit: '%' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const m = clamp(v.margin / 100, 0, 0.99)
      const price = v.cost / (1 - m)
      return {
        rows: [['建议售价', f2(price)], ['毛利', f2(price - v.cost)], ['加价率', pct((price - v.cost) / v.cost, 2)]],
        chips: [`售价 ${f2(price)}`],
        notes: '售价 = 成本 ÷ (1 − 目标毛利率)。',
      }
    }

export default function Tool() {
  return <CalcTool description='按目标毛利率反推建议售价。' fields={fields} compute={compute} />
}
