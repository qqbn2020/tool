import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'

const fields: CalcToolProps['fields'] = [
  { key: 'year', label: 'ISO 年', def: '2026' },
  { key: 'week', label: '周数', def: '1' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const jan4 = new Date(Date.UTC(v.year, 0, 4))
      const day = (jan4.getUTCDay() + 6) % 7
      const monday = new Date(jan4); monday.setUTCDate(jan4.getUTCDate() - day + (Math.round(v.week) - 1) * 7)
      const sunday = new Date(monday); sunday.setUTCDate(monday.getUTCDate() + 6)
      return { rows: [['周一', monday.toISOString().slice(0, 10)], ['周日', sunday.toISOString().slice(0, 10)]], chips: [monday.toISOString().slice(0, 10)] }
    }

export default function Tool() {
  return <CalcTool description='由 ISO 年与周数反查该周周一日期。' fields={fields} compute={compute} />
}
