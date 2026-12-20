import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'val', label: '数值', def: '101325' },
  { key: 'from', label: '从', def: 'pa', options: [{"value":"pa","label":"Pa"},{"value":"kpa","label":"kPa"},{"value":"bar","label":"bar"},{"value":"atm","label":"atm"},{"value":"psi","label":"psi"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const toPa = { pa: 1, kpa: 1000, bar: 100000, atm: 101325, psi: 6894.757 }
      const pa = v.val * toPa[raw.from]
      return { rows: [['Pa', r(pa, 2)], ['kPa', r(pa / 1000, 5)], ['bar', r(pa / 1e5, 6)], ['atm', r(pa / 101325, 6)], ['psi', r(pa / 6894.757, 4)]], chips: [r(pa / 1e5, 3) + ' bar'] }
    }

export default function Tool() {
  return <CalcTool description='Pa、kPa、bar、atm、psi 互转。' fields={fields} compute={compute} />
}
