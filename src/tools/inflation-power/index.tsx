import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r, f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'amt', label: '金额', def: '1000000', unit: '元' },
  { key: 'rate', label: '年通胀率', def: '3', unit: '%' },
  { key: 'years', label: '年数', def: '20', unit: '年' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const factor = Math.pow(1 + v.rate / 100, v.years)
      const real = v.amt / factor
      return {
        rows: [
          ['未来名义金额', f2(v.amt)],
          ['累计通胀倍数', r(factor, 4)],
          ['折合今天购买力', f2(real)],
          ['购买力损失', f2(v.amt - real)],
        ],
        chips: [`购买力 ${f2(real)}`],
      }
    }

export default function Tool() {
  return <CalcTool description='计算通胀下未来金额的实际购买力。' fields={fields} compute={compute} />
}
