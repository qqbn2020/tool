import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'bill', label: '账单金额', def: '500' },
  { key: 'tip', label: '小费比例', def: '10', unit: '%' },
  { key: 'people', label: '人数', def: '4' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const tip = v.bill * v.tip / 100, total = v.bill + tip
      return { rows: [['小费', f2(tip)], ['总额', f2(total)], ['人均', f2(v.people > 0 ? total / v.people : 0)]], chips: [`人均 ${f2(v.people > 0 ? total / v.people : 0)}`] }
    }

export default function Tool() {
  return <CalcTool description='按小费比例与人数计算人均应付。' fields={fields} compute={compute} />
}
