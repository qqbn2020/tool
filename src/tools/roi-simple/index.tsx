import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2, pct } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'cost', label: '投入', def: '100000' },
  { key: 'value', label: '当前价值', def: '120000' },
  { key: 'years', label: '持有年数', def: '2' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const roi = (v.value - v.cost) / v.cost
      const annual = v.years > 0 ? Math.pow(v.value / v.cost, 1 / v.years) - 1 : 0
      return { rows: [['总收益', f2(v.value - v.cost)], ['ROI', pct(roi, 2)], ['年化回报', pct(annual, 2)]], chips: [`ROI ${pct(roi, 1)}`] }
    }

export default function Tool() {
  return <CalcTool description='计算投资 ROI 与年化回报。' fields={fields} compute={compute} />
}
