import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'val', label: '数值', def: '1013.25' },
  { key: 'mode', label: '输入', def: 'hpa', options: [{"value":"hpa","label":"气压(hPa)"},{"value":"alt","label":"海拔(m)"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      if (raw.mode === 'alt') { const p = 1013.25 * Math.pow(1 - 2.25577e-5 * v.val, 5.25588); return { rows: [['海拔', v.val + ' m'], ['估算气压', f2(p) + ' hPa']], chips: [f2(p) + ' hPa'] } }
      const alt = 44330 * (1 - Math.pow(v.val / 1013.25, 1 / 5.25588))
      return { rows: [['气压', v.val + ' hPa'], ['估算海拔', f2(alt) + ' m']], chips: [f2(alt) + ' m'] }
    }

export default function Tool() {
  return <CalcTool description='由气压估算海拔或反向换算。' fields={fields} compute={compute} />
}
