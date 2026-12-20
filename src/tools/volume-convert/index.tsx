import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'val', label: '数值', def: '1' },
  { key: 'from', label: '从', def: 'l', options: [{"value":"ml","label":"毫升"},{"value":"l","label":"升"},{"value":"cc","label":"立方厘米"},{"value":"gal","label":"加仑(美)"},{"value":"floz","label":"液体盎司"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const toMl = { ml: 1, l: 1000, cc: 1, gal: 3785.411784, floz: 29.5735296 }
      const ml = v.val * toMl[raw.from]
      return { rows: [['毫升', r(ml, 4)], ['升', r(ml / 1000, 6)], ['立方厘米', r(ml, 4)], ['美制加仑', r(ml / 3785.411784, 5)], ['液体盎司', r(ml / 29.5735296, 4)]], chips: [r(ml / 1000, 3) + ' L'] }
    }

export default function Tool() {
  return <CalcTool description='毫升、升、立方厘米、加仑互转。' fields={fields} compute={compute} />
}
