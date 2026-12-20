import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'

const fields: CalcToolProps['fields'] = [
  { key: 'fgR', label: '前景 R', def: '255' },
  { key: 'fgG', label: '前景 G', def: '0' },
  { key: 'fgB', label: '前景 B', def: '0' },
  { key: 'alpha', label: '不透明度', def: '0.5' },
  { key: 'bgR', label: '背景 R', def: '255' },
  { key: 'bgG', label: '背景 G', def: '255' },
  { key: 'bgB', label: '背景 B', def: '255' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const a = Math.max(0, Math.min(1, v.alpha))
      const mix = [v.fgR, v.fgG, v.fgB].map((f, i) => Math.round(f * a + [v.bgR, v.bgG, v.bgB][i] * (1 - a)))
      const hex = '#' + mix.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')
      return { rows: [['前景色', `rgb(${v.fgR},${v.fgG},${v.fgB})`], ['背景色', `rgb(${v.bgR},${v.bgG},${v.bgB})`], ['不透明度', String(a)], ['结果 RGB', mix.join(', ')], ['结果 HEX', hex]], chips: [hex] }
    }

export default function Tool() {
  return <CalcTool description='计算半透明前景叠加到背景上的实际颜色。' fields={fields} compute={compute} />
}
