import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'P', label: '本金', def: '100000' },
  { key: 'rate', label: '年利率', def: '5', unit: '%' },
  { key: 'years', label: '年数', def: '10' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const R = v.rate / 100
      const yr = v.P * Math.pow(1 + R, v.years)
      const q = v.P * Math.pow(1 + R / 4, v.years * 4)
      const mo = v.P * Math.pow(1 + R / 12, v.years * 12)
      const day = v.P * Math.pow(1 + R / 365, v.years * 365)
      return { rows: [['年复利', f2(yr)], ['季复利', f2(q)], ['月复利', f2(mo)], ['日复利', f2(day)]], chips: [`月复利 ${f2(mo)}`] }
    }

export default function Tool() {
  return <CalcTool description='对比年/季/月/日复利的最终收益。' fields={fields} compute={compute} />
}
