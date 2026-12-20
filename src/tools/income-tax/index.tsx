import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'salary', label: '税前月薪', def: '15000', unit: '元' },
  { key: 'rate', label: '社保公积金比例', def: '15', unit: '%' },
  { key: 'threshold', label: '个税起征点', def: '5000', unit: '元' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const social = v.salary * v.rate / 100
      const taxable = Math.max(0, v.salary - social - v.threshold)
      let tax = 0
      const brackets = [[3000, 0.03, 0], [12000, 0.1, 210], [25000, 0.2, 1410], [35000, 0.25, 2660], [55000, 0.3, 4410], [80000, 0.35, 7160], [Infinity, 0.45, 15160]]
      for (const [cap, rr, qq] of brackets) if (taxable <= cap) { tax = Math.max(0, taxable * rr - qq); break }
      return {
        rows: [['社保公积金', f2(social)], ['应纳税所得额', f2(taxable)], ['个税', f2(tax)], ['到手工资', f2(v.salary - social - tax)]],
        chips: [`到手 ${f2(v.salary - social - tax)}`],
        notes: '按月度税率表粗略估算，未计入专项附加扣除，实际以税务为准。',
      }
    }

export default function Tool() {
  return <CalcTool description='估算五险一金与个税后的到手工资。' fields={fields} compute={compute} />
}
