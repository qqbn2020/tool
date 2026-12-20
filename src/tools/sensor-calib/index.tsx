import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'raw', label: '当前 ADC 值', def: '512' },
  { key: 'a0', label: '标定点0 原始值', def: '0' },
  { key: 'b0', label: '标定点0 物理量', def: '0' },
  { key: 'a1', label: '标定点1 原始值', def: '1023' },
  { key: 'b1', label: '标定点1 物理量', def: '100' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const k = v.a1 !== v.a0 ? (v.b1 - v.b0) / (v.a1 - v.a0) : 0
      const out = v.b0 + k * (v.raw - v.a0)
      return {
        rows: [
          ['斜率 k', r(k, 6)],
          ['物理量 = b0 + k·(raw−a0)', r(out, 4)],
          ['标定公式', `y = ${r(k, 6)}·x + ${r(v.b0 - k * v.a0, 4)}`],
        ],
        chips: [`结果 ${r(out, 2)}`],
        notes: '采用两点线性插值标定，两点原始值不能相同。',
      }
    }

export default function Tool() {
  return <CalcTool description='两点标定：把 ADC 原始值线性映射到物理量。' fields={fields} compute={compute} />
}
