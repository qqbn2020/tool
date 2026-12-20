import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2, pct } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'now', label: '现价', def: '85' },
  { key: 'discount', label: '折扣(几折)', def: '8.5' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const rate = v.discount > 0 && v.discount <= 10 ? v.discount / 10 : 1
      const origin = v.now / rate
      return { rows: [['原价', f2(origin)], ['现价', f2(v.now)], ['节省', f2(origin - v.now)], ['折扣', pct(1 - rate, 1) + ' off']], chips: [`原价 ${f2(origin)}`] }
    }

export default function Tool() {
  return <CalcTool description='由现价与折扣反推原价与节省金额。' fields={fields} compute={compute} />
}
