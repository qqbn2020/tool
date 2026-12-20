import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2, pmt } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'P', label: '贷款本金', def: '1000000', unit: '元' },
  { key: 'annual', label: '年利率', def: '4.2', unit: '%' },
  { key: 'years', label: '贷款年限', def: '30', unit: '年' },
  { key: 'mode', label: '还款方式', def: 'equal', options: [{"value":"equal","label":"等额本息"},{"value":"principal","label":"等额本金"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const n = Math.round(v.years * 12), mr = v.annual / 100 / 12
      if (n <= 0) return { rows: [['错误', '年限须大于 0']], notes: '' }
      if (raw.mode === 'principal') {
        const first = v.P / n + v.P * mr
        const last = v.P / n + (v.P / n) * mr
        const total = v.P * mr * (n + 1) / 2
        return { rows: [['首月月供', f2(first)], ['末月月供', f2(last)], ['每月递减', f2(v.P * mr / n)], ['总利息', f2(total)], ['还款总额', f2(v.P + total)]], chips: [`首月 ${f2(first)}`], notes: '等额本金：每月还固定本金，利息逐月递减。' }
      }
      const m = pmt(v.P, mr, n)
      const total = m * n - v.P
      return { rows: [['每月月供', f2(m)], ['还款月数', String(n)], ['总利息', f2(total)], ['还款总额', f2(m * n)]], chips: [`月供 ${f2(m)}`], notes: '等额本息：每月还款额固定。' }
    }

export default function Tool() {
  return <CalcTool description='等额本息/等额本金计算月供、总利息与还款总额。' fields={fields} compute={compute} />
}
