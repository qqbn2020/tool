import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'pt', label: '发射功率', def: '20', unit: 'dBm' },
  { key: 'gt', label: '发射增益', def: '2', unit: 'dBi' },
  { key: 'gr', label: '接收增益', def: '2', unit: 'dBi' },
  { key: 'f', label: '频率', def: '2400', unit: 'MHz' },
  { key: 'd', label: '距离', def: '100', unit: 'm' },
  { key: 'sens', label: '接收灵敏度', def: '-80', unit: 'dBm' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const fspl = 32.44 + 20 * Math.log10(v.f) + 20 * Math.log10(v.d / 1000)
      const pr = v.pt + v.gt + v.gr - fspl
      const margin = pr - v.sens
      return {
        rows: [
          ['自由空间损耗', `${r(fspl, 2)} dB`],
          ['接收功率', `${r(pr, 2)} dBm`],
          ['链路余量', `${r(margin, 2)} dB`],
          ['链路状态', margin > 0 ? '可用' : '不足'],
        ],
        chips: [margin > 0 ? '链路可用' : '余量不足'],
        notes: 'FSPL = 32.44 + 20log₁₀f(MHz) + 20log₁₀d(km)，未计入遮挡与多径。',
      }
    }

export default function Tool() {
  return <CalcTool description='用自由空间损耗估算接收功率与通信余量。' fields={fields} compute={compute} />
}
