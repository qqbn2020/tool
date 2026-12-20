import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'F', label: '集中力 F', def: '1000', unit: 'N' },
  { key: 'L', label: '梁长 L', def: '4', unit: 'm' },
  { key: 'E', label: '弹性模量 E', def: '200000000000', unit: 'Pa' },
  { key: 'I', label: '截面惯性矩 I', def: '0.0001', unit: 'm⁴' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const { F, L, E, I } = v
      const M = F * L / 4
      const defl = E > 0 && I > 0 ? F * Math.pow(L, 3) / (48 * E * I) : 0
      return {
        rows: [
          ['最大弯矩 M = FL/4', `${r(M, 2)} N·m`],
          ['跨中最大挠度 δ = FL³/(48EI)', `${r(defl, 6)} m`],
          ['挠度（毫米）', `${r(defl * 1000, 3)} mm`],
          ['支反力（每端）', `${r(F / 2, 2)} N`],
        ],
        chips: [`弯矩 ${r(M, 1)} N·m`],
        notes: '假设简支梁、载荷作用于跨中、材料线弹性。钢 E 约 2.0×10¹¹ Pa，矩形截面 I=bh³/12。',
      }
    }

export default function Tool() {
  return <CalcTool description='简支梁中央集中载荷的弯矩与挠度估算。' fields={fields} compute={compute} />
}
