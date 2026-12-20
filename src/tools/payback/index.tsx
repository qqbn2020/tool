import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r, pct } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'invest', label: '初始投资', def: '500000', unit: '元' },
  { key: 'annual', label: '年净现金流', def: '80000', unit: '元' },
]

const compute: CalcToolProps['compute'] = (v) => {
      if (v.annual <= 0) return { rows: [['错误', '年现金流须大于 0']], notes: '' }
      return {
        rows: [['静态回收期', r(v.invest / v.annual, 2) + ' 年'], ['年回报率', pct(v.annual / v.invest, 2)]],
        chips: [`${r(v.invest / v.annual, 1)} 年回本`],
      }
    }

export default function Tool() {
  return <CalcTool description='根据初始投资与年现金流计算回收期。' fields={fields} compute={compute} />
}
