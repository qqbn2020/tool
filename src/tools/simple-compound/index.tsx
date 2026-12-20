import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'P', label: '本金', def: '100000', unit: '元' },
  { key: 'rate', label: '年利率', def: '5', unit: '%' },
  { key: 'years', label: '年数', def: '10', unit: '年' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const R = v.rate / 100, t = v.years
      const simple = v.P * (1 + R * t)
      const compound = v.P * Math.pow(1 + R, t)
      return {
        rows: [
          ['单利本息', f2(simple)], ['单利利息', f2(simple - v.P)],
          ['复利本息', f2(compound)], ['复利利息', f2(compound - v.P)],
          ['复利多收益', f2(compound - simple)],
        ],
        chips: [`复利 ${f2(compound)}`],
        notes: '复利按年复利计算，长期差距随年限与利率增大。',
      }
    }

export default function Tool() {
  return <CalcTool description='同一笔本金在单利与复利下的收益对比。' fields={fields} compute={compute} />
}
