import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2, pmt } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'P', label: '剩余本金', def: '800000', unit: '元' },
  { key: 'annual', label: '年利率', def: '4.2', unit: '%' },
  { key: 'paid', label: '已还月数', def: '60', unit: '月' },
  { key: 'years', label: '原总年限', def: '30', unit: '年' },
  { key: 'extra', label: '提前还款额', def: '100000', unit: '元' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const n = Math.round(v.years * 12) - v.paid, mr = v.annual / 100 / 12
      if (n <= 0 || v.P <= 0) return { rows: [['错误', '参数不合法']], notes: '' }
      const oldM = pmt(v.P, mr, n)
      const remain = Math.max(0, v.P - v.extra)
      const mShort = pmt(remain, mr, n)
      const saveInterest = (v.extra) * mr
      return {
        rows: [
          ['原月供', f2(oldM)], ['剩余期数', String(n)],
          ['方案A 缩短期限后月供', f2(mShort)],
          ['方案A 预计节省利息', f2(saveInterest * n / 2)],
          ['方案B 减少月供后新本金', f2(remain)],
          ['每月少还约', f2(oldM - mShort)],
        ],
        chips: [`原月供 ${f2(oldM)}`],
        notes: '粗略估算：方案A 保持月供、缩短年限省息更多；方案B 降低月供、期限不变。实际以银行重算为准。',
      }
    }

export default function Tool() {
  return <CalcTool description='比较提前还款后缩短期限与减少月供两种方案。' fields={fields} compute={compute} />
}
