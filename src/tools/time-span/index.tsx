import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'h', label: '小时', def: '2' },
  { key: 'm', label: '分钟', def: '35' },
  { key: 's', label: '秒', def: '0' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const total = v.h * 3600 + v.m * 60 + v.s
      return { rows: [['总秒数', String(total)], ['总分钟', r(total / 60, 4)], ['总小时', r(total / 3600, 4)], ['天', r(total / 86400, 6)]], chips: [`${v.h}h${v.m}m${v.s}s`] }
    }

export default function Tool() {
  return <CalcTool description='把多段时长相加并换算为多种单位。' fields={fields} compute={compute} />
}
