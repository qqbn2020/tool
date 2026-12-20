import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'

const fields: CalcToolProps['fields'] = [
  { key: 'date', label: '纪念日期', def: '2020-01-01' },
]

const compute: CalcToolProps['compute'] = (_v, raw) => {
      const d = new Date(raw.date), now = new Date()
      if (isNaN(d.getTime())) return { rows: [['错误', '日期格式不合法']], notes: '' }
      const days = Math.floor((now.getTime() - d.getTime()) / 86400000)
      const years = Math.floor(days / 365.25)
      return { rows: [['已过去', `${days} 天`], ['约合', `${years} 年`], ['总小时', String(days * 24)], ['1000天纪念', days < 1000 ? `还有 ${1000 - days} 天` : `已过 ${days - 1000} 天`]], chips: [`${days} 天`] }
    }

export default function Tool() {
  return <CalcTool description='计算在一起或某事件已过去多少天。' fields={fields} compute={compute} />
}
