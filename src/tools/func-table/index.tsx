import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { r } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'fn', label: '函数', def: 'sin', options: [{"value":"sin","label":"sin"},{"value":"cos","label":"cos"},{"value":"tan","label":"tan"},{"value":"x²","label":"x²"},{"value":"√x","label":"√x"},{"value":"ln x","label":"ln x"},{"value":"e^x","label":"e^x"}] },
  { key: 'from', label: '起点 x', def: '0' },
  { key: 'to', label: '终点 x', def: '10' },
  { key: 'step', label: '步长', def: '1' },
]

const compute: CalcToolProps['compute'] = (v, raw) => {
      if (v.step <= 0) return { rows: [['错误', '步长必须大于 0']], notes: '' }
      const kind = raw.fn
      const lines = ['x\t' + kind]
      let i = 0
      for (let x = v.from; x <= v.to + 1e-9 && i < 200; x += v.step, i++) {
        let y = Math.sin(x)
        if (kind === 'cos') y = Math.cos(x)
        else if (kind === 'tan') y = Math.tan(x)
        else if (kind === 'x²') y = x * x
        else if (kind === '√x') y = Math.sqrt(x)
        else if (kind === 'ln x') y = Math.log(x)
        else if (kind === 'e^x') y = Math.exp(x)
        lines.push(`${r(x, 4)}\t${r(y, 6)}`)
      }
      return {
        rows: [['区间', `${v.from} ~ ${v.to}，步长 ${v.step}`], [kind + ' 取值', lines.length > 2 ? lines.slice(1, 13).join('  ') : '无']],
        text: lines.join('\n'),
        notes: '表格文本可复制，最多生成 200 行。',
      }
    }

export default function Tool() {
  return <CalcTool description='按步长生成常见函数在区间内的取值表。' fields={fields} compute={compute} />
}
