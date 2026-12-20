import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'a', label: '方案A 月薪', def: '15000' },
  { key: 'am', label: '方案A 月薪数', def: '12' },
  { key: 'b', label: '方案B 月薪', def: '13000' },
  { key: 'bm', label: '方案B 月薪数', def: '14' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const ya = v.a * v.am, yb = v.b * v.bm
      return { rows: [['方案A 年收入', f2(ya)], ['方案B 年收入', f2(yb)], ['差额', f2(Math.abs(ya - yb))], ['推荐', ya >= yb ? '方案A' : '方案B']], chips: [ya >= yb ? '方案A' : '方案B'] }
    }

export default function Tool() {
  return <CalcTool description='对比两份工作的年总收入与到手。' fields={fields} compute={compute} />
}
