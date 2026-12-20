import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'

const fields: CalcToolProps['fields'] = [
  { key: 'birth', label: '出生日期', def: '1995-06-15' },
]

const compute: CalcToolProps['compute'] = (_v, raw) => {
      const b = new Date(raw.birth), now = new Date()
      if (isNaN(b.getTime())) return { rows: [['错误', '日期格式不合法']], notes: '' }
      let years = now.getFullYear() - b.getFullYear()
      let months = now.getMonth() - b.getMonth()
      let days = now.getDate() - b.getDate()
      if (days < 0) { months--; days += new Date(now.getFullYear(), now.getMonth(), 0).getDate() }
      if (months < 0) { years--; months += 12 }
      const totalDays = Math.floor((now.getTime() - b.getTime()) / 86400000)
      const next = new Date(now.getFullYear(), b.getMonth(), b.getDate())
      if (next < now) next.setFullYear(next.getFullYear() + 1)
      const until = Math.ceil((next.getTime() - now.getTime()) / 86400000)
      return { rows: [['周岁', `${years} 岁`], ['精确', `${years}岁${months}月${days}天`], ['已出生天数', String(totalDays)], ['距下次生日', `${until} 天`]], chips: [`${years} 岁`] }
    }

export default function Tool() {
  return <CalcTool description='按生日算精确年龄与下次生日倒计时。' fields={fields} compute={compute} />
}
