import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'amount', label: '薪资', def: '15000' },
  { key: 'period', label: '周期', def: 'month', options: [{"value":"year","label":"年薪"},{"value":"month","label":"月薪"},{"value":"day","label":"日薪"}] },
  { key: 'hours', label: '每天工时', def: '8' },
  { key: 'days', label: '每月工作天数', def: '21.75' },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const year = raw.period === 'year' ? v.amount : raw.period === 'month' ? v.amount * 12 : v.amount * v.days * 12
      const month = year / 12
      const hourly = month / (v.hours * v.days)
      return { rows: [['年薪', f2(year)], ['月薪', f2(month)], ['日薪', f2(month / v.days)], ['时薪', f2(hourly)]], chips: [`时薪 ${f2(hourly)}`] }
    }

export default function Tool() {
  return <CalcTool description='年薪、月薪与时薪互相换算。' fields={fields} compute={compute} />
}
