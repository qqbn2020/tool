import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'a1', label: 'a₁x+b₁y=c₁ 中的 a₁', def: '2' },
  { key: 'b1', label: 'b₁', def: '1' },
  { key: 'c1', label: 'c₁', def: '5' },
  { key: 'a2', label: 'a₂x+b₂y=c₂ 中的 a₂', def: '1' },
  { key: 'b2', label: 'b₂', def: '-1' },
  { key: 'c2', label: 'c₂', def: '1' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const D = v.a1 * v.b2 - v.a2 * v.b1
      if (D === 0) return { rows: [['判别式 D', '0'], ['解', '无唯一解（平行或重合）']], chips: ['无唯一解'] }
      const Dx = v.c1 * v.b2 - v.c2 * v.b1
      const Dy = v.a1 * v.c2 - v.a2 * v.c1
      return {
        rows: [['判别式 D', r(D, 4)], ['x = Dx/D', r(Dx / D, 6)], ['y = Dy/D', r(Dy / D, 6)], ['验算1', r(v.a1 * Dx / D + v.b1 * Dy / D, 4)], ['验算2', r(v.a2 * Dx / D + v.b2 * Dy / D, 4)]],
        chips: [`x=${r(Dx / D, 2)}, y=${r(Dy / D, 2)}`],
      }
    }

export default function Tool() {
  return <CalcTool description='用克拉默法则解二元一次方程组。' fields={fields} compute={compute} />
}
