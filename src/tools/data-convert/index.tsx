import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'val', label: '数值', def: '1' },
  { key: 'from', label: '从', def: 'gb', options: [{"value":"bit","label":"bit"},{"value":"b","label":"Byte"},{"value":"kb","label":"KB"},{"value":"mb","label":"MB"},{"value":"gb","label":"GB"},{"value":"tb","label":"TB"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const toBit = { bit: 1, b: 8, kb: 8e3, mb: 8e6, gb: 8e9, tb: 8e12 }
      const bits = v.val * toBit[raw.from]
      return { rows: [['bit', r(bits, 2)], ['Byte', r(bits / 8, 2)], ['KB', r(bits / 8e3, 4)], ['MB', r(bits / 8e6, 6)], ['GB', r(bits / 8e9, 8)], ['TB', r(bits / 8e12, 10)]], chips: [r(bits / 8e9, 3) + ' GB'] }
    }

export default function Tool() {
  return <CalcTool description='bit、Byte、KB、MB、GB、TB 互转。' fields={fields} compute={compute} />
}
