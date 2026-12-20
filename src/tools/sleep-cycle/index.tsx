import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'wake', label: '计划起床时间', def: '7:00' },
  { key: 'cycles', label: '睡眠周期数', def: '5' },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const p = raw.wake.split(':'), wake = Number(p[0]) + Number(p[1]) / 60
      const back = v.cycles * 1.5
      let bed = wake - back; if (bed < 0) bed += 24
      const h = Math.floor(bed), m = Math.round((bed % 1) * 60)
      return { rows: [['建议入睡时间', `${h}:${String(m).padStart(2, '0')}`], ['睡眠时长', f2(back) + ' 小时'], ['周期数', String(v.cycles)]], chips: [`${h}:${String(m).padStart(2, '0')} 入睡`] }
    }

export default function Tool() {
  return <CalcTool description='按90分钟周期推荐入睡或起床时间。' fields={fields} compute={compute} />
}
