import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r, pct, parseNums } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'data', label: '测量值（空格分隔）', def: '10.02 10.01 9.99 10.03 10.00' },
  { key: 'true', label: '真值（可选，0 表示未知）', def: '10' },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const xs = parseNums(raw.data)
      const n = xs.length
      if (!n) return { rows: [['错误', '请输入测量值']], notes: '' }
      const mean = xs.reduce((a, b) => a + b, 0) / n
      const varc = n > 1 ? xs.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1) : 0
      const sd = Math.sqrt(varc)
      const sem = n > 0 ? sd / Math.sqrt(n) : 0
      const err = v.true !== 0 ? Math.abs(mean - v.true) : 0
      const rel = v.true !== 0 ? err / Math.abs(v.true) : 0
      return {
        rows: [
          ['样本数 n', String(n)],
          ['平均值', r(mean, 6)],
          ['样本标准差 s', r(sd, 6)],
          ['标准误 SEM', r(sem, 6)],
          ['绝对误差', r(err, 6)],
          ['相对误差', v.true !== 0 ? pct(rel, 3) : '真值未知'],
          ['结果表示', `${r(mean, 4)} ± ${r(sem, 4)}`],
        ],
        chips: [`均值 ${r(mean, 3)}`],
      }
    }

export default function Tool() {
  return <CalcTool description='计算平均值、标准差、相对误差与不确定度。' fields={fields} compute={compute} />
}
