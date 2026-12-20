import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r, f2, pct } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'debts', label: '债务(金额:利率%，逗号分隔)', def: '5000:18,20000:6,8000:12' },
  { key: 'budget', label: '每月还款预算', def: '3000', unit: '元' },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const list = raw.debts.split(/[,，]/).map((s) => s.split(/[:：]/)).filter((a) => a.length >= 2)
        .map((a) => ({ amt: Number(a[0]), rate: Number(a[1]) / 100 })).filter((d) => Number.isFinite(d.amt) && d.amt > 0)
      if (!list.length) return { rows: [['错误', '请按 金额:利率 格式输入']], notes: '' }
      const snow = [...list].sort((a, b) => a.amt - b.amt).map((d) => `${f2(d.amt)}(${pct(d.rate, 0)})`).join(' → ')
      const ava = [...list].sort((a, b) => b.rate - a.rate).map((d) => `${f2(d.amt)}(${pct(d.rate, 0)})`).join(' → ')
      const total = list.reduce((a, d) => a + d.amt, 0)
      return {
        rows: [
          ['债务总数', String(list.length)], ['债务合计', f2(total)],
          ['雪球法顺序(先小)', snow], ['雪崩法顺序(先高息)', ava],
          ['按预算理论月数', r(Math.ceil(total / v.budget), 0) + ' 月(不计息)'],
        ],
        chips: [`共 ${list.length} 笔`],
        notes: '雪球法心理激励强，雪崩法总利息通常更低。',
      }
    }

export default function Tool() {
  return <CalcTool description='对比雪球法(先还小额)与雪崩法(先还高息)的还款顺序。' fields={fields} compute={compute} />
}
