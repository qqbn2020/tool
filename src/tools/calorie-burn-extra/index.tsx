import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r, f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'w', label: '体重', def: '70', unit: 'kg' },
  { key: 'met', label: '运动强度', def: '7', options: [{"value":"3.5","label":"散步"},{"value":"5","label":"快走"},{"value":"7","label":"慢跑"},{"value":"9","label":"跑步"},{"value":"6","label":"骑车"}] },
  { key: 'min', label: '时长', def: '60', unit: '分钟' },
]

const compute: CalcToolProps['compute'] = (v) => ({ rows: [['消耗热量', f2(v.met * v.w * v.min / 60) + ' kcal'], ['约合米饭', r(v.met * v.w * v.min / 60 / 200, 1) + ' 碗'], ['MET 值', String(v.met)]], chips: [f2(v.met * v.w * v.min / 60) + ' kcal'] })

export default function Tool() {
  return <CalcTool description='按体重、运动类型与时长估算消耗。' fields={fields} compute={compute} />
}
