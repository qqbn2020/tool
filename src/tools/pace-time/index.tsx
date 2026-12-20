import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'dist', label: '距离', def: '42.195', unit: 'km' },
  { key: 'pace', label: '配速(分/公里)', def: '5.5' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const mins = v.dist * v.pace, h = Math.floor(mins / 60), m = Math.floor(mins % 60), s = Math.round((mins % 1) * 60)
      return { rows: [['预计用时', `${h}小时${m}分${s}秒`], ['总分钟', f2(mins)], ['每5公里', f2(v.pace * 5) + ' 分'], ['半程用时', f2(mins / 2) + ' 分']], chips: [`${h}h${m}m`] }
    }

export default function Tool() {
  return <CalcTool description='跑步配速、距离、时间三者互算。' fields={fields} compute={compute} />
}
