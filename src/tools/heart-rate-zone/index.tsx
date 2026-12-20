import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'

const fields: CalcToolProps['fields'] = [
  { key: 'age', label: '年龄', def: '30' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const max = 220 - v.age
      return { rows: [['估算最大心率', String(max)], ['燃脂区(60-70%)', `${Math.round(max * 0.6)}–${Math.round(max * 0.7)}`], ['有氧区(70-80%)', `${Math.round(max * 0.7)}–${Math.round(max * 0.8)}`], ['无氧区(80-90%)', `${Math.round(max * 0.8)}–${Math.round(max * 0.9)}`]], chips: [`最大 ${max}`] }
    }

export default function Tool() {
  return <CalcTool description='按年龄估算最大心率与各训练区间。' fields={fields} compute={compute} />
}
