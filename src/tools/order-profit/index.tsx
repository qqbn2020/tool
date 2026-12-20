import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2, pct } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'rev', label: '销售收入', def: '200', unit: '元' },
  { key: 'cost', label: '商品成本', def: '120', unit: '元' },
  { key: 'ship', label: '运费', def: '10', unit: '元' },
  { key: 'fee', label: '平台/手续费', def: '10', unit: '元' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const totalCost = v.cost + v.ship + v.fee
      const profit = v.rev - totalCost
      return {
        rows: [['总成本', f2(totalCost)], ['净利润', f2(profit)], ['利润率', pct(v.rev > 0 ? profit / v.rev : 0, 2)]],
        chips: [`利润 ${f2(profit)}`],
      }
    }

export default function Tool() {
  return <CalcTool description='计算单个订单的毛利、净利润与利润率。' fields={fields} compute={compute} />
}
