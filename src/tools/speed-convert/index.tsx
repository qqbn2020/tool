import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'val', label: '数值', def: '100' },
  { key: 'from', label: '从', def: 'kmh', options: [{"value":"ms","label":"m/s"},{"value":"kmh","label":"km/h"},{"value":"mph","label":"mph"},{"value":"knot","label":"节"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const toMs = { ms: 1, kmh: 1 / 3.6, mph: 0.44704, knot: 0.514444 }
      const ms = v.val * toMs[raw.from]
      return { rows: [['m/s', r(ms, 4)], ['km/h', r(ms * 3.6, 4)], ['mph', r(ms / 0.44704, 4)], ['节', r(ms / 0.514444, 4)]], chips: [r(ms * 3.6, 1) + ' km/h'] }
    }

export default function Tool() {
  return <CalcTool description='m/s、km/h、mph、节互转。' fields={fields} compute={compute} />
}
