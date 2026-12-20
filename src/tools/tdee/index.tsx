import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'w', label: '体重', def: '70', unit: 'kg' },
  { key: 'h', label: '身高', def: '175', unit: 'cm' },
  { key: 'age', label: '年龄', def: '30' },
  { key: 'sex', label: '性别', def: 'm', options: [{"value":"m","label":"男"},{"value":"f","label":"女"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const bmr = raw.sex === 'm' ? 10 * v.w + 6.25 * v.h - 5 * v.age + 5 : 10 * v.w + 6.25 * v.h - 5 * v.age - 161
      return { rows: [['基础代谢 BMR', f2(bmr) + ' kcal'], ['久坐 TDEE', f2(bmr * 1.2) + ' kcal'], ['中度 TDEE', f2(bmr * 1.55) + ' kcal'], ['高强度 TDEE', f2(bmr * 1.725) + ' kcal']], chips: [`BMR ${f2(bmr)}`] }
    }

export default function Tool() {
  return <CalcTool description='算 BMR 与不同活动水平下的 TDEE。' fields={fields} compute={compute} />
}
