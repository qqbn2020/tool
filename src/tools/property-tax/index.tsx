import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'price', label: '房价', def: '2000000' },
  { key: 'area', label: '面积', def: '100', unit: '㎡' },
  { key: 'rate', label: '契税率', def: '1.5', unit: '%' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const deed = v.price * v.rate / 100
      const other = v.price * 0.005
      return { rows: [['契税', f2(deed)], ['其他费用(估)', f2(other)], ['税费合计', f2(deed + other)], ['含税总成本', f2(v.price + deed + other)]], chips: [`税费 ${f2(deed + other)}`] }
    }

export default function Tool() {
  return <CalcTool description='汇总购房各项税费与总成本。' fields={fields} compute={compute} />
}
