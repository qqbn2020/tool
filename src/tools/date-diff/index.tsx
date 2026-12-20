import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'a', label: '日期 A', def: '2026-01-01' },
  { key: 'b', label: '日期 B', def: '2026-06-01' },
]

const compute: CalcToolProps['compute'] = (_v, raw) => {
      const a = new Date(raw.a), b = new Date(raw.b)
      if (isNaN(a.getTime()) || isNaN(b.getTime())) return { rows: [['错误', '日期格式不合法']], notes: '' }
      const days = Math.round((b.getTime() - a.getTime()) / 86400000)
      return { rows: [['相差天数', String(Math.abs(days))], ['相差周数', r(Math.abs(days) / 7, 2)], ['相差月数(约)', r(Math.abs(days) / 30.44, 2)], ['先后', days >= 0 ? 'B 晚于 A' : 'B 早于 A']], chips: [`${Math.abs(days)} 天`] }
    }

export default function Tool() {
  return <CalcTool description='计算两个日期相差的天数/周/月。' fields={fields} compute={compute} />
}
