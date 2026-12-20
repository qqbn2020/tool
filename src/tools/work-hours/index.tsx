import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'in', label: '上班时间(如 9:00)', def: '9:00' },
  { key: 'out', label: '下班时间(如 18:30)', def: '18:30' },
  { key: 'break', label: '午休分钟', def: '60' },
  { key: 'standard', label: '标准工时', def: '8' },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const parse = (s) => { const p = s.split(':'); return Number(p[0]) + Number(p[1]) / 60 }
      const worked = parse(raw.out) - parse(raw.in) - v.break / 60
      const overtime = Math.max(0, worked - v.standard)
      return { rows: [['实际工时', r(worked, 2) + ' 小时'], ['加班时长', r(overtime, 2) + ' 小时'], ['是否加班', overtime > 0 ? '是' : '否']], chips: [`${r(worked, 1)} 小时`] }
    }

export default function Tool() {
  return <CalcTool description='由上下班打卡时间算实际工时与加班。' fields={fields} compute={compute} />
}
