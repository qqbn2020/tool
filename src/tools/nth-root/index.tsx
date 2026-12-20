import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'x', label: '被开方数 x', def: '27' },
  { key: 'n', label: '根指数 n', def: '3' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const n = Math.floor(v.n)
      if (n <= 0) return { rows: [['错误', '根指数须为正整数']], notes: '' }
      let res
      if (v.x < 0 && n % 2 === 0) res = NaN
      else if (v.x < 0) res = -Math.pow(-v.x, 1 / n)
      else res = Math.pow(v.x, 1 / n)
      return {
        rows: [['结果', Number.isFinite(res) ? r(res, 8) : '无实数根'], ['验算', Number.isFinite(res) ? r(Math.pow(res, n), 6) : '—']],
        chips: [Number.isFinite(res) ? `${r(res, 4)}` : '无实数根'],
      }
    }

export default function Tool() {
  return <CalcTool description='计算任意正数或负数的 n 次方根。' fields={fields} compute={compute} />
}
