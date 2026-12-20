import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r, quadratic } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'a', label: 'a', def: '1' },
  { key: 'b', label: 'b', def: '-3' },
  { key: 'c', label: 'c', def: '2' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const d = v.b * v.b - 4 * v.a * v.c
      return {
        rows: [['判别式 Δ', r(d, 4)], ['解', quadratic(v.a, v.b, v.c)], ['根的性质', d > 0 ? '两个不等实根' : d === 0 ? '两个相等实根' : '无实根']],
        chips: [d >= 0 ? '有实根' : '无实根'],
      }
    }

export default function Tool() {
  return <CalcTool description='求 ax²+bx+c=0 的实数根并显示判别式。' fields={fields} compute={compute} />
}
