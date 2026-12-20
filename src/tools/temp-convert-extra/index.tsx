import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'val', label: '数值', def: '25' },
  { key: 'from', label: '从', def: 'c', options: [{"value":"c","label":"摄氏度"},{"value":"f","label":"华氏度"},{"value":"k","label":"开尔文"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      let c
      if (raw.from === 'f') c = (v.val - 32) * 5 / 9
      else if (raw.from === 'k') c = v.val - 273.15
      else c = v.val
      return { rows: [['摄氏度', r(c, 4)], ['华氏度', r(c * 9 / 5 + 32, 4)], ['开尔文', r(c + 273.15, 4)]], chips: [r(c, 1) + ' °C'] }
    }

export default function Tool() {
  return <CalcTool description='摄氏、华氏、开尔文互转。' fields={fields} compute={compute} />
}
