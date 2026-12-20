import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'rho', label: '液体密度 ρ', def: '1000', unit: 'kg/m³' },
  { key: 'g', label: '重力加速度 g', def: '9.8', unit: 'm/s²' },
  { key: 'h', label: '深度 h', def: '2', unit: 'm' },
  { key: 'V', label: '排开体积 V', def: '0.01', unit: 'm³' },
  { key: 'm', label: '物体质量 m', def: '5', unit: 'kg' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const P = v.rho * v.g * v.h
      const Fb = v.rho * v.g * v.V
      const G = v.m * v.g
      const state = Fb > G ? '上浮' : Fb < G ? '下沉' : '悬浮'
      return {
        rows: [
          ['液体压强 P=ρgh', `${r(P, 1)} Pa`],
          ['浮力 F=ρgV', `${r(Fb, 2)} N`],
          ['物体重力 G=mg', `${r(G, 2)} N`],
          ['浮沉判断', state],
        ],
        chips: [state],
      }
    }

export default function Tool() {
  return <CalcTool description='计算液体压强、浮力并判断物体浮沉。' fields={fields} compute={compute} />
}
