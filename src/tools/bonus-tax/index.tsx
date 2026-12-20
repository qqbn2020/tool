import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2, pct } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'bonus', label: '年终奖金额', def: '100000', unit: '元' },
  { key: 'salary', label: '月薪(判断阈值用)', def: '10000', unit: '元' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const brackets = [
        [3000, 0.03, 0], [12000, 0.1, 210], [25000, 0.2, 1410], [35000, 0.25, 2660],
        [55000, 0.3, 4410], [80000, 0.35, 7160], [Infinity, 0.45, 15160],
      ]
      const m = v.bonus / 12
      let rate = 0.45, quick = 15160
      for (const [cap, rr, qq] of brackets) if (m <= cap) { rate = rr; quick = qq; break }
      const tax = v.bonus * rate - quick
      return {
        rows: [
          ['奖金 ÷ 12', f2(m)], ['适用税率', pct(rate, 0)], ['速算扣除数', f2(quick)],
          ['应缴个税', f2(Math.max(0, tax))], ['税后到手', f2(v.bonus - Math.max(0, tax))],
        ],
        chips: [`税 ${f2(Math.max(0, tax))}`],
        notes: '按 2019 起全年一次性奖金单独计税方法估算，具体以税务机关规定为准。',
      }
    }

export default function Tool() {
  return <CalcTool description='按全年一次性奖金政策计算年终奖个税。' fields={fields} compute={compute} />
}
