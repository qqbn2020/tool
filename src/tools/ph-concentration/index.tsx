import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'mode', label: '输入类型', def: 'ph', options: [{"value":"ph","label":"pH 值"},{"value":"conc","label":"氢离子浓度 mol/L"}] },
  { key: 'val', label: '数值', def: '7' },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      if (raw.mode === 'conc') {
        const c = v.val
        const ph = c > 0 ? -Math.log10(c) : 0
        return { rows: [['氢离子浓度', `${c} mol/L`], ['pH', r(ph, 3)], ['性质', ph < 7 ? '酸性' : ph > 7 ? '碱性' : '中性']], chips: [`pH ${r(ph, 2)}`] }
      }
      const ph = v.val
      const c = Math.pow(10, -ph)
      return { rows: [['pH', String(ph)], ['氢离子浓度', `${c.toExponential(4)} mol/L`], ['性质', ph < 7 ? '酸性' : ph > 7 ? '碱性' : '中性']], chips: [`[H⁺] ${c.toExponential(2)}`] }
    }

export default function Tool() {
  return <CalcTool description='pH 与氢离子浓度互算，支持强酸强碱。' fields={fields} compute={compute} />
}
