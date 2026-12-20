import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'age', label: '宠物年龄', def: '3' },
  { key: 'type', label: '宠物', def: 'dog', options: [{"value":"dog","label":"狗"},{"value":"cat","label":"猫"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      let human
      if (raw.type === 'dog') human = v.age <= 2 ? v.age * 10.5 : 21 + (v.age - 2) * 4.3
      else human = v.age <= 2 ? (v.age === 1 ? 15 : 24) : 24 + (v.age - 2) * 4
      return { rows: [['宠物年龄', String(v.age)], ['等效人类年龄', r(human, 1) + ' 岁']], chips: [`≈ ${r(human, 0)} 岁`] }
    }

export default function Tool() {
  return <CalcTool description='把宠物年龄换算成人类的等效年龄。' fields={fields} compute={compute} />
}
