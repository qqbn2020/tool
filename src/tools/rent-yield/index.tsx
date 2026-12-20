import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r, f2, pct } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'price', label: '房产总价', def: '2000000', unit: '元' },
  { key: 'rent', label: '月租金', def: '6000', unit: '元' },
  { key: 'cost', label: '年持有成本', def: '5000', unit: '元' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const annual = v.rent * 12 - v.cost
      const gross = v.rent * 12 / v.price
      const net = annual / v.price
      return {
        rows: [
          ['年租金收入', f2(v.rent * 12)], ['年净收益', f2(annual)],
          ['毛收益率', pct(gross, 2)], ['净收益率', pct(net, 2)],
          ['回本年限(净)', net > 0 ? r(1 / net, 1) + ' 年' : '—'],
        ],
        chips: [`净回报 ${pct(net, 2)}`],
      }
    }

export default function Tool() {
  return <CalcTool description='计算房产租金回报率与回本年限。' fields={fields} compute={compute} />
}
