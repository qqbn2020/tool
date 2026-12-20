import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'r', label: '半径 r', def: '5' },
  { key: 'deg', label: '扇形圆心角（度）', def: '60' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const { r: R, deg } = v
      return {
        rows: [
          ['直径', r(2 * R, 4)],
          ['周长 C=2πr', r(2 * Math.PI * R, 4)],
          ['面积 S=πr²', r(Math.PI * R * R, 4)],
          [`${deg}° 扇形弧长`, r(2 * Math.PI * R * deg / 360, 4)],
          [`${deg}° 扇形面积`, r(Math.PI * R * R * deg / 360, 4)],
        ],
        chips: [`面积 ${r(Math.PI * R * R, 2)}`],
      }
    }

export default function Tool() {
  return <CalcTool description='由半径或直径算圆的周长、面积、扇形相关量。' fields={fields} compute={compute} />
}
