import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'pka', label: 'pKa', def: '4.76' },
  { key: 'ph', label: '目标 pH', def: '5.0' },
  { key: 'c', label: '总浓度', def: '0.1', unit: 'mol/L' },
  { key: 'vol', label: '配制体积', def: '1', unit: 'L' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const ratio = Math.pow(10, v.ph - v.pka)
      const base = v.c * v.vol * ratio / (1 + ratio)
      const acid = v.c * v.vol - base
      return {
        rows: [
          ['[A⁻]/[HA] 比值', r(ratio, 4)],
          ['弱酸用量', `${r(acid, 4)} mol`],
          ['共轭碱用量', `${r(base, 4)} mol`],
          ['有效缓冲范围', `${r(v.pka - 1, 2)} ~ ${r(v.pka + 1, 2)}`],
        ],
        chips: [`比值 ${r(ratio, 2)}`],
        notes: 'pH = pKa + log([A⁻]/[HA])，缓冲能力在 pH≈pKa 时最强。',
      }
    }

export default function Tool() {
  return <CalcTool description='按 Henderson-Hasselbalch 方程算缓冲液配比。' fields={fields} compute={compute} />
}
