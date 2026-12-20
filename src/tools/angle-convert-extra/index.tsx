import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'val', label: '数值', def: '180' },
  { key: 'from', label: '从', def: 'deg', options: [{"value":"deg","label":"度"},{"value":"rad","label":"弧度"},{"value":"grad","label":"梯度"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      let deg = v.val
      if (raw.from === 'rad') deg = v.val * 180 / Math.PI
      else if (raw.from === 'grad') deg = v.val * 0.9
      return { rows: [['度', r(deg, 6)], ['弧度', r(deg * Math.PI / 180, 8)], ['梯度', r(deg / 0.9, 6)], ['毫弧度', r(deg * Math.PI / 180 * 1000, 4)]], chips: [r(deg * Math.PI / 180, 4) + ' rad'] }
    }

export default function Tool() {
  return <CalcTool description='度、弧度、梯度、毫弧度互转。' fields={fields} compute={compute} />
}
