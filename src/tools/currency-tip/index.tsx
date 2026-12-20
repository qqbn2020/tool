import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'total', label: '总金额', def: '600' },
  { key: 'people', label: '人数', def: '3' },
]

const compute: CalcToolProps['compute'] = (v) => ({ rows: [['总额', f2(v.total)], ['人数', String(v.people)], ['人均', f2(v.people > 0 ? v.total / v.people : 0)]], chips: [`人均 ${f2(v.people > 0 ? v.total / v.people : 0)}`] })

export default function Tool() {
  return <CalcTool description='按人数与自定义比例分摊账单。' fields={fields} compute={compute} />
}
