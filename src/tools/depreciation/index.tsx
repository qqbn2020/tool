import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'cost', label: '资产原值', def: '100000', unit: '元' },
  { key: 'salvage', label: '残值', def: '10000', unit: '元' },
  { key: 'years', label: '使用年限', def: '10', unit: '年' },
  { key: 'year', label: '查看第几年', def: '3', unit: '年' },
]

const compute: CalcToolProps['compute'] = (v) => {
      if (v.years <= 0) return { rows: [['错误', '年限须大于 0']], notes: '' }
      const straight = (v.cost - v.salvage) / v.years
      const rate = 2 / v.years
      const y = Math.min(Math.max(1, Math.round(v.year)), Math.round(v.years))
      const declining = v.cost * Math.pow(1 - rate, y - 1) * rate
      return {
        rows: [['年折旧(直线法)', f2(straight)], ['直线法账面价值', f2(v.cost - straight * y)], [`第${y}年折旧(双倍余额递减)`, f2(declining)]],
        chips: [`直线 ${f2(straight)}/年`],
      }
    }

export default function Tool() {
  return <CalcTool description='直线法与余额递减法计算资产折旧。' fields={fields} compute={compute} />
}
