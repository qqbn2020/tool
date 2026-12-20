import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2, pct } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'P', label: '借款本金', def: '10000' },
  { key: 'pay', label: '每期还款', def: '900' },
  { key: 'n', label: '期数', def: '12' },
]

const compute: CalcToolProps['compute'] = (v) => {
      let lo = 0, hi = 1
      if (v.pay * v.n <= v.P) return { rows: [['错误', '总还款需大于本金']], notes: '' }
      for (let i = 0; i < 200; i++) {
        const mid = (lo + hi) / 2
        const pv = v.pay * (Math.pow(1 + mid, v.n) - 1) / (mid * Math.pow(1 + mid, v.n))
        if (pv > v.P) lo = mid; else hi = mid
      }
      const mr = (lo + hi) / 2
      return { rows: [['实际月利率', pct(mr, 3)], ['实际年化(近似)', pct(mr * 12, 2)], ['总还款', f2(v.pay * v.n)]], chips: [`月息 ${pct(mr, 2)}`] }
    }

export default function Tool() {
  return <CalcTool description='由每期还款额反推实际月利率。' fields={fields} compute={compute} />
}
