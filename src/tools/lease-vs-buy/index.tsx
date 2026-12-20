import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'price', label: '房价', def: '2000000' },
  { key: 'rent', label: '月租', def: '6000' },
  { key: 'rate', label: '房贷利率', def: '4.2', unit: '%' },
  { key: 'down', label: '首付比例', def: '30', unit: '%' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const loan = v.price * (1 - v.down / 100), interest = loan * v.rate / 100
      const rentYear = v.rent * 12
      return { rows: [['买房年利息(估算)', f2(interest)], ['租房年租金', f2(rentYear)], ['每年差额', f2(interest - rentYear)], ['哪种更低', interest < rentYear ? '买房利息更低' : '租房更低']], chips: [interest < rentYear ? '买房' : '租房'] }
    }

export default function Tool() {
  return <CalcTool description='粗略对比租房与买房的年度成本。' fields={fields} compute={compute} />
}
