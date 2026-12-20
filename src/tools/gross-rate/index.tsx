import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { pct } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'rate', label: '周期收益率', def: '2', unit: '%' },
  { key: 'periods', label: '每年期数', def: '12' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const annualSimple = v.rate * v.periods
      const annualCompound = (Math.pow(1 + v.rate / 100, v.periods) - 1) * 100
      return { rows: [['单利年化', pct(annualSimple / 100, 2)], ['复利年化', pct(annualCompound / 100, 2)]], chips: [`年化 ${pct(annualCompound / 100, 1)}`] }
    }

export default function Tool() {
  return <CalcTool description='把任意周期收益率换算为年化收益率。' fields={fields} compute={compute} />
}
