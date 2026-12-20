import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r, f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'w', label: '体重', def: '70', unit: 'kg' },
  { key: 'act', label: '活动量', def: '1.3', options: [{"value":"1.2","label":"久坐"},{"value":"1.3","label":"轻度"},{"value":"1.5","label":"中度"},{"value":"1.7","label":"高强度"}] },
]

const compute: CalcToolProps['compute'] = (v) => ({ rows: [['基础饮水', f2(v.w * 35) + ' ml'], ['活动调整后', f2(v.w * 35 * v.act / 1.3) + ' ml'], ['约合杯数(250ml)', r(v.w * 35 * v.act / 1.3 / 250, 1) + ' 杯']], chips: [f2(v.w * 35 * v.act / 1.3) + ' ml'] })

export default function Tool() {
  return <CalcTool description='按体重与活动量推荐每日饮水量。' fields={fields} compute={compute} />
}
