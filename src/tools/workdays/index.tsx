import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'

const fields: CalcToolProps['fields'] = [
  { key: 'start', label: '开始日期', def: '2026-01-01' },
  { key: 'end', label: '结束日期', def: '2026-12-31' },
]

const compute: CalcToolProps['compute'] = (_v, raw) => {
      const a = new Date(raw.start), b = new Date(raw.end)
      if (isNaN(a.getTime()) || isNaN(b.getTime())) return { rows: [['错误', '日期格式不合法']], notes: '' }
      let days = 0, work = 0, cur = new Date(a)
      while (cur <= b && days < 100000) { const d = cur.getDay(); if (d !== 0 && d !== 6) work++; cur.setDate(cur.getDate() + 1); days++ }
      return { rows: [['总天数', String(days)], ['工作日', String(work)], ['周末天数', String(days - work)]], chips: [`${work} 个工作日`], notes: '未扣除法定节假日，仅排除周六周日。' }
    }

export default function Tool() {
  return <CalcTool description='计算两日期间的工作日天数。' fields={fields} compute={compute} />
}
