import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'w', label: '重量', def: '100', unit: 'kg' },
  { key: 'reps', label: '次数', def: '5' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const epley = v.w * (1 + v.reps / 30), brzycki = v.w / (1.0278 - 0.0278 * v.reps)
      return { rows: [['Epley 公式', f2(epley) + ' kg'], ['Brzycki 公式', Number.isFinite(brzycki) ? f2(brzycki) + ' kg' : '—'], ['80% 训练重量', f2(epley * 0.8) + ' kg']], chips: [`1RM ≈ ${f2(epley)} kg`] }
    }

export default function Tool() {
  return <CalcTool description='由训练重量与次数估算最大单次重量。' fields={fields} compute={compute} />
}
