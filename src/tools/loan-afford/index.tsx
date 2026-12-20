import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'income', label: '月收入', def: '20000' },
  { key: 'ratio', label: '月供收入比上限', def: '40', unit: '%' },
  { key: 'down', label: '首付比例', def: '30', unit: '%' },
  { key: 'rate', label: '年利率', def: '4.2', unit: '%' },
  { key: 'years', label: '年限', def: '30' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const maxPay = v.income * v.ratio / 100, mr = v.rate / 100 / 12, n = Math.round(v.years * 12)
      const loan = mr > 0 ? maxPay * (Math.pow(1 + mr, n) - 1) / (mr * Math.pow(1 + mr, n)) : maxPay * n
      const price = loan / (1 - v.down / 100)
      return { rows: [['可承受月供', f2(maxPay)], ['可贷款额', f2(loan)], ['可承受房价', f2(price)], ['所需首付', f2(price * v.down / 100)]], chips: [`房价 ${f2(price)}`] }
    }

export default function Tool() {
  return <CalcTool description='按月收入与首付估算可承受房价。' fields={fields} compute={compute} />
}
