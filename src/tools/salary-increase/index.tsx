import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'old', label: '原月薪', def: '15000' },
  { key: 'pct', label: '涨幅', def: '10', unit: '%' },
]

const compute: CalcToolProps['compute'] = (v) => { const add = v.old * v.pct / 100; return { rows: [['涨薪金额', f2(add)], ['新月薪', f2(v.old + add)], ['新年薪', f2((v.old + add) * 12)]], chips: [`新月薪 ${f2(v.old + add)}`] } }

export default function Tool() {
  return <CalcTool description='计算涨薪幅度与新薪资。' fields={fields} compute={compute} />
}
