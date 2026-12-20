import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { factorial, comb, perm } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'n', label: '总数 n', def: '10' },
  { key: 'k', label: '选取数 k', def: '3' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const n = Math.floor(v.n), k = Math.floor(v.k)
      return {
        rows: [
          ['组合数 C(n,k)', comb(n, k)],
          ['排列数 P(n,k)', perm(n, k)],
          ['n!', factorial(n)],
          ['有效性', k >= 0 && k <= n ? '有效' : 'k 需在 0~n 之间'],
        ],
        chips: [`C = ${comb(n, k)}`],
      }
    }

export default function Tool() {
  return <CalcTool description='精确计算组合数 C(n,k) 与排列数 P(n,k)。' fields={fields} compute={compute} />
}
