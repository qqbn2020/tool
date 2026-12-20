import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'val', label: '数值', def: '1' },
  { key: 'from', label: '从', def: 'kg', options: [{"value":"g","label":"克"},{"value":"kg","label":"千克"},{"value":"jin","label":"斤"},{"value":"lb","label":"磅"},{"value":"oz","label":"盎司"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const toG = { g: 1, kg: 1000, jin: 500, lb: 453.59237, oz: 28.3495231 }
      const g = v.val * toG[raw.from]
      return { rows: [['克', r(g, 4)], ['千克', r(g / 1000, 6)], ['斤', r(g / 500, 4)], ['磅', r(g / 453.59237, 4)], ['盎司', r(g / 28.3495231, 4)]], chips: [r(g / 1000, 4) + ' kg'] }
    }

export default function Tool() {
  return <CalcTool description='克、千克、斤、磅、盎司互转。' fields={fields} compute={compute} />
}
