import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'val', label: '数值', def: '1' },
  { key: 'from', label: '从', def: 'sqm', options: [{"value":"sqm","label":"平方米"},{"value":"sqkm","label":"平方公里"},{"value":"mu","label":"亩"},{"value":"sqft","label":"平方英尺"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const toSqm = { sqm: 1, sqkm: 1e6, mu: 666.6666667, sqft: 0.09290304 }
      const sqm = v.val * toSqm[raw.from]
      return { rows: [['平方米', r(sqm, 4)], ['平方公里', r(sqm / 1e6, 8)], ['亩', r(sqm / 666.6666667, 4)], ['平方英尺', r(sqm / 0.09290304, 2)]], chips: [r(sqm, 2) + ' ㎡'] }
    }

export default function Tool() {
  return <CalcTool description='平方米、平方公里、亩、平方英尺互转。' fields={fields} compute={compute} />
}
