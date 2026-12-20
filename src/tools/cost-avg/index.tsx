import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2, clamp } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'price', label: '售价', def: '100' },
  { key: 'margin', label: '毛利率', def: '40', unit: '%' },
]

const compute: CalcToolProps['compute'] = (v) => { const cost = v.price * (1 - clamp(v.margin / 100, 0, 0.99)); return { rows: [['成本', f2(cost)], ['毛利', f2(v.price - cost)]], chips: [`成本 ${f2(cost)}`] } }

export default function Tool() {
  return <CalcTool description='由售价与毛利率反推成本。' fields={fields} compute={compute} />
}
