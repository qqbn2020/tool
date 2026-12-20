import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'income', label: '月收入', def: '15000', unit: '元' },
  { key: 'model', label: '分配模型', def: '532', options: [{"value":"532","label":"50/30/20"},{"value":"631","label":"60/30/10"},{"value":"443","label":"40/40/20"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const p = raw.model === '631' ? [0.6, 0.3, 0.1] : raw.model === '443' ? [0.4, 0.4, 0.2] : [0.5, 0.3, 0.2]
      return {
        rows: [
          ['必要开支', f2(v.income * p[0])], ['想要开支', f2(v.income * p[1])],
          ['储蓄/投资', f2(v.income * p[2])], ['合计', f2(v.income)],
        ],
        chips: [`存 ${f2(v.income * p[2])}`],
      }
    }

export default function Tool() {
  return <CalcTool description='按月收入按 50/30/20 等比例分配预算。' fields={fields} compute={compute} />
}
