import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'

const fields: CalcToolProps['fields'] = [
  { key: 'date', label: '基准日期', def: '2026-01-01' },
  { key: 'n', label: '数值', def: '100' },
  { key: 'unit', label: '单位', def: 'day', options: [{"value":"day","label":"天"},{"value":"month","label":"月"},{"value":"year","label":"年"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const d = new Date(raw.date)
      if (isNaN(d.getTime())) return { rows: [['错误', '日期格式不合法']], notes: '' }
      const r2 = new Date(d)
      if (raw.unit === 'day') r2.setDate(d.getDate() + v.n)
      else if (raw.unit === 'month') r2.setMonth(d.getMonth() + v.n)
      else r2.setFullYear(d.getFullYear() + v.n)
      return { rows: [['原日期', raw.date], ['结果日期', r2.toISOString().slice(0, 10)], ['星期', ['日', '一', '二', '三', '四', '五', '六'][r2.getDay()]]], chips: [r2.toISOString().slice(0, 10)] }
    }

export default function Tool() {
  return <CalcTool description='在某日期上加减若干天/月/年。' fields={fields} compute={compute} />
}
