import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'sig', label: '信号功率', def: '100', unit: 'mW' },
  { key: 'noise', label: '噪声功率', def: '1', unit: 'mW' },
  { key: 'nf', label: '噪声系数 NF', def: '2', unit: 'dB' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const snrLin = v.noise > 0 ? v.sig / v.noise : 0
      const snrDb = snrLin > 0 ? 10 * Math.log10(snrLin) : 0
      const nfLin = Math.pow(10, v.nf / 10)
      return {
        rows: [
          ['信噪比（线性）', r(snrLin, 4)],
          ['信噪比（dB）', `${r(snrDb, 2)} dB`],
          ['噪声系数（线性）', r(nfLin, 4)],
          ['输出 SNR 估算', `${r(snrDb - v.nf, 2)} dB`],
        ],
        chips: [`SNR ${r(snrDb, 1)} dB`],
        notes: 'dB = 10·log₁₀(比值)，噪声系数每增加 1 dB，输出信噪比降低 1 dB。',
      }
    }

export default function Tool() {
  return <CalcTool description='dB 与线性比互算，级联噪声系数与 SNR 估算。' fields={fields} compute={compute} />
}
