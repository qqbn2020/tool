import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2, pct } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'P', label: '分期本金', def: '12000', unit: '元' },
  { key: 'fee', label: '每期手续费率', def: '0.6', unit: '%' },
  { key: 'n', label: '期数', def: '12', unit: '期' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const feePer = v.P * v.fee / 100
      const totalFee = feePer * v.n
      const approxApr = (2 * v.n * feePer / (v.P * (v.n + 1))) * 12
      return {
        rows: [
          ['每期手续费', f2(feePer)], ['总手续费', f2(totalFee)],
          ['每期还款', f2(v.P / v.n + feePer)],
          ['实际年化(近似)', pct(approxApr, 2)],
        ],
        chips: [`年化约 ${pct(approxApr, 1)}`],
        notes: '近似公式 IRR≈2·n·费/(本金·(n+1))·12，实际以银行为准。',
      }
    }

export default function Tool() {
  return <CalcTool description='把分期手续费率换算为实际年化利率(IRR 近似)。' fields={fields} compute={compute} />
}
