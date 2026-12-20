import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2, pmt } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'P', label: '本金', def: '12000' },
  { key: 'rate', label: '年利率', def: '6', unit: '%' },
  { key: 'n', label: '期数', def: '12' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const mr = v.rate / 100 / 12, n = Math.round(v.n)
      if (n <= 0) return { rows: [['错误', '期数须大于 0']], notes: '' }
      const m = pmt(v.P, mr, n)
      const lines = ['期数\t还款\t本金\t利息\t余额']
      let bal = v.P
      for (let i = 1; i <= n && i <= 60; i++) { const int = bal * mr, prin = m - int; bal -= prin; lines.push(`${i}\t${f2(m)}\t${f2(prin)}\t${f2(int)}\t${f2(Math.max(0, bal))}`) }
      return { rows: [['每期还款', f2(m)], ['总还款', f2(m * n)], ['总利息', f2(m * n - v.P)]], text: lines.join('\n'), notes: '完整计划表可复制，最多显示 60 期。' }
    }

export default function Tool() {
  return <CalcTool description='生成等额本息每期还款明细。' fields={fields} compute={compute} />
}
