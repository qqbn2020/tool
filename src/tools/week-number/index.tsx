import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'

const fields: CalcToolProps['fields'] = [
  { key: 'date', label: '日期', def: '2026-12-20' },
]

const compute: CalcToolProps['compute'] = (_v, raw) => {
      const d = new Date(raw.date)
      if (isNaN(d.getTime())) return { rows: [['错误', '日期格式不合法']], notes: '' }
      const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
      const dayNum = (t.getUTCDay() + 6) % 7
      t.setUTCDate(t.getUTCDate() - dayNum + 3)
      const firstThu = new Date(Date.UTC(t.getUTCFullYear(), 0, 4))
      const week = 1 + Math.round((t.getTime() - firstThu.getTime()) / 604800000 - ((firstThu.getUTCDay() + 6) % 7 - 3) / 7)
      const monday = new Date(d); monday.setDate(d.getDate() - (d.getDay() + 6) % 7)
      const weekDates = [] as any[]
      for (let i = 0; i < 7; i++) { const x = new Date(monday); x.setDate(monday.getDate() + i); weekDates.push(`${x.getMonth() + 1}/${x.getDate()}`) }
      return { rows: [['ISO 周数', `第 ${week} 周`], ['所在年', String(t.getUTCFullYear())], ['本周日期', weekDates.join('  ')]], chips: [`第 ${week} 周`] }
    }

export default function Tool() {
  return <CalcTool description='查某日期是第几周并列出该周日期。' fields={fields} compute={compute} />
}
