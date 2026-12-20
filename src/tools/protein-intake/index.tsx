import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r, f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'weight', label: '体重', def: '70', unit: 'kg' },
  { key: 'goal', label: '目标', def: '1.6', options: [{"value":"1.2","label":"普通 1.2g/kg"},{"value":"1.6","label":"增肌 1.6g/kg"},{"value":"2.0","label":"高强度 2.0g/kg"}] },
]

const compute: CalcToolProps['compute'] = (v) => ({ rows: [['每日蛋白质', f2(v.weight * v.goal) + ' g'], ['每餐参考(3餐)', f2(v.weight * v.goal / 3) + ' g'], ['约合鸡蛋', r(v.weight * v.goal / 6, 1) + ' 个']], chips: [f2(v.weight * v.goal) + ' g/天'] })

export default function Tool() {
  return <CalcTool description='按体重与训练目标算每日蛋白质需求。' fields={fields} compute={compute} />
}
