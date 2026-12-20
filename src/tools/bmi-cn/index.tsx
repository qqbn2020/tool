import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r, f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'h', label: '身高', def: '175', unit: 'cm' },
  { key: 'w', label: '体重', def: '70', unit: 'kg' },
  { key: 'age', label: '年龄', def: '30' },
  { key: 'sex', label: '性别', def: 'm', options: [{"value":"m","label":"男"},{"value":"f","label":"女"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const m = v.h / 100, bmi = v.w / (m * m)
      const bmr = raw.sex === 'm' ? 10 * v.w + 6.25 * v.h - 5 * v.age + 5 : 10 * v.w + 6.25 * v.h - 5 * v.age - 161
      const level = bmi < 18.5 ? '偏瘦' : bmi < 24 ? '正常' : bmi < 28 ? '超重' : '肥胖'
      return { rows: [['BMI', r(bmi, 2) + ' (' + level + ')'], ['健康体重区间', f2(18.5 * m * m) + '–' + f2(23.9 * m * m) + ' kg'], ['基础代谢', f2(bmr) + ' kcal'], ['每日消耗(轻活动)', f2(bmr * 1.375) + ' kcal']], chips: [`BMI ${r(bmi, 1)}`] }
    }

export default function Tool() {
  return <CalcTool description='计算 BMI、健康体重区间与基础代谢。' fields={fields} compute={compute} />
}
