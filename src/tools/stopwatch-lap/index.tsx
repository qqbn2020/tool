import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'start', label: '开始时刻(秒)', def: '0' },
  { key: 'end', label: '结束时刻(秒)', def: '125.5' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const d = Math.max(0, v.end - v.start)
      const h = Math.floor(d / 3600), m = Math.floor(d % 3600 / 60), s = d % 60
      return { rows: [['经过时间', `${h}h ${m}m ${s.toFixed(2)}s`], ['总秒数', f2(d)], ['总毫秒', String(Math.round(d * 1000))]], chips: [`${m}m${s.toFixed(1)}s`] }
    }

export default function Tool() {
  return <CalcTool description='说明:本工具为纯本地秒表逻辑演示。' fields={fields} compute={compute} />
}
