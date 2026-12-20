import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2, pct, parseNums } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'cf', label: '现金流(第0期起，逗号分隔)', def: '-1000,300,400,500' },
  { key: 'rate', label: '折现率', def: '10', unit: '%' },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const xs = parseNums(raw.cf.replace(/,/g, ' '))
      if (xs.length < 2) return { rows: [['错误', '请输入至少两期现金流']], notes: '' }
      const R = v.rate / 100
      const npv = xs.reduce((a, c, i) => a + c / Math.pow(1 + R, i), 0)
      let lo = -0.9, hi = 10
      for (let i = 0; i < 200; i++) {
        const mid = (lo + hi) / 2
        const val = xs.reduce((a, c, k) => a + c / Math.pow(1 + mid, k), 0)
        if (val > 0) lo = mid; else hi = mid
      }
      const irr = (lo + hi) / 2
      return {
        rows: [['期数', String(xs.length)], ['净现值 NPV', f2(npv)], ['内部收益率 IRR', pct(irr, 2)], ['折现率', pct(R, 2)]],
        chips: [`NPV ${f2(npv)}`],
        notes: 'IRR 用二分法求解，现金流需含至少一负一正值。',
      }
    }

export default function Tool() {
  return <CalcTool description='按现金流计算净现值与内部收益率(二分法)。' fields={fields} compute={compute} />
}
