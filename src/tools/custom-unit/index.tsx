import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'val', label: '数值', def: '100' },
  { key: 'factor', label: '1 A = ? B', def: '3.6' },
  { key: 'dir', label: '方向', def: 'ab', options: [{"value":"ab","label":"A → B"},{"value":"ba","label":"B → A"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const out = raw.dir === 'ab' ? v.val * v.factor : v.val / v.factor
      return { rows: [[raw.dir === 'ab' ? 'A→B' : 'B→A', r(out, 6)]], chips: [r(out, 3)] }
    }

export default function Tool() {
  return <CalcTool description='自定义两个单位的系数做互转。' fields={fields} compute={compute} />
}
