import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'm', label: '质量 m', def: '1000', unit: 'g' },
  { key: 'V', label: '体积 V', def: '500', unit: 'cm³' },
]

const compute: CalcToolProps['compute'] = (v) => ({ rows: [['密度 ρ=m/V', r(v.m / v.V, 6) + ' g/cm³'], ['换算', r(v.m / v.V * 1000, 2) + ' kg/m³'], ['相对水比重', r(v.m / v.V, 4)]], chips: [r(v.m / v.V, 3) + ' g/cm³'] })

export default function Tool() {
  return <CalcTool description='质量、体积、密度三者互算并判断浮沉。' fields={fields} compute={compute} />
}
