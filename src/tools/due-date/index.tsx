import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'lmp', label: '末次月经第一天', def: '2026-06-01' },
]

const compute: CalcToolProps['compute'] = (_v, raw) => {
      const d = new Date(raw.lmp), now = new Date()
      if (isNaN(d.getTime())) return { rows: [['错误', '日期格式不合法']], notes: '' }
      const due = new Date(d); due.setDate(d.getDate() + 280)
      const days = Math.floor((now.getTime() - d.getTime()) / 86400000)
      return { rows: [['预产期', due.toISOString().slice(0, 10)], ['当前孕周', days >= 0 ? r(days / 7, 1) + ' 周' : '—'], ['已孕天数', String(Math.max(0, days))], ['距预产期', String(Math.ceil((due.getTime() - now.getTime()) / 86400000)) + ' 天']], chips: [due.toISOString().slice(0, 10)] }
    }

export default function Tool() {
  return <CalcTool description='按末次月经推算预产期与当前孕周。' fields={fields} compute={compute} />
}
