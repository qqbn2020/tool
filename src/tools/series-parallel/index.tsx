import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r, parseNums } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'vals', label: '元件值（空格分隔）', def: '100 200 300' },
  { key: 'type', label: '元件类型', def: 'R', options: [{"value":"R","label":"电阻（Ω）"},{"value":"C","label":"电容（μF）"}] },
  { key: 'mode', label: '连接方式', def: 'series', options: [{"value":"series","label":"串联"},{"value":"parallel","label":"并联"}] },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      const xs = parseNums(raw.vals)
      if (!xs.length) return { rows: [['错误', '请输入至少一个数值']], notes: '' }
      const unit = v.type === 1 || raw.type === 'C' ? 'μF' : 'Ω'
      const isC = raw.type === 'C'
      const series = raw.mode === 'series'
      let eq
      if (series) {
        if (isC) eq = 1 / xs.reduce((a, x) => a + 1 / x, 0)
        else eq = xs.reduce((a, x) => a + x, 0)
      } else {
        if (isC) eq = xs.reduce((a, x) => a + x, 0)
        else eq = 1 / xs.reduce((a, x) => a + 1 / x, 0)
      }
      return {
        rows: [
          ['元件个数', String(xs.length)],
          [series ? '串联等效' : '并联等效', `${r(eq, 6)} ${unit}`],
          ['元件类型', isC ? '电容' : '电阻'],
        ],
        chips: [`等效 ${r(eq, 4)} ${unit}`],
        notes: isC ? '注意：电容串并联规律与电阻相反（串联倒数求和、并联直接相加）。' : '电阻串联直接相加、并联取倒数求和。',
      }
    }

export default function Tool() {
  return <CalcTool description='计算多个电阻或电容串联、并联后的等效值。' fields={fields} compute={compute} />
}
