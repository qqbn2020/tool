import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'val', label: '数值', def: '8' },
  { key: 'from', label: '单位', def: 'l100', options: [{"value":"l100","label":"L/100km"},{"value":"mpg","label":"MPG(美)"},{"value":"mpguk","label":"MPG(英)"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      let l100
      if (raw.from === 'mpg') l100 = 235.214583 / v.val
      else if (raw.from === 'mpguk') l100 = 282.480936 / v.val
      else l100 = v.val
      return { rows: [['L/100km', f2(l100)], ['MPG(美)', f2(l100 > 0 ? 235.214583 / l100 : 0)], ['MPG(英)', f2(l100 > 0 ? 282.480936 / l100 : 0)], ['km/L', f2(l100 > 0 ? 100 / l100 : 0)]], chips: [f2(l100) + ' L/100km'] }
    }

export default function Tool() {
  return <CalcTool description='L/100km 与 MPG 互转。' fields={fields} compute={compute} />
}
