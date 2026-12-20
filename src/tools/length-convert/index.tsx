import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'val', label: '数值', def: '1' },
  { key: 'from', label: '从', def: 'm', options: [{"value":"mm","label":"毫米"},{"value":"cm","label":"厘米"},{"value":"m","label":"米"},{"value":"km","label":"公里"},{"value":"in","label":"英寸"},{"value":"ft","label":"英尺"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const toMm = { mm: 1, cm: 10, m: 1000, km: 1000000, in: 25.4, ft: 304.8 }
      const mm = v.val * toMm[raw.from]
      return { rows: [['毫米', r(mm, 4)], ['厘米', r(mm / 10, 4)], ['米', r(mm / 1000, 6)], ['公里', r(mm / 1e6, 8)], ['英寸', r(mm / 25.4, 4)], ['英尺', r(mm / 304.8, 4)]], chips: [r(mm / 1000, 4) + ' m'] }
    }

export default function Tool() {
  return <CalcTool description='毫米、厘米、米、公里、英寸、英尺互转。' fields={fields} compute={compute} />
}
