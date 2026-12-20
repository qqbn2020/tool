import SvgGenTool, { type SvgGenToolProps } from '../../shared/runtime/SvgGenTool'

const controls: SvgGenToolProps['controls'] = [
  { key: 'size', label: '网格大小', type: 'range', def: '40', min: 10, max: 100 },
  { key: 'bg', label: '背景色', type: 'color', def: '#ffffff' },
  { key: 'line', label: '线条色', type: 'color', def: '#cbd5e1' },
]

const build: SvgGenToolProps['build'] = (v: Record<string, string>) => {
      const s = Number(v.size) || 40
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="100%"><defs><pattern id="p" width="' + s + '" height="' + s + '" patternUnits="userSpaceOnUse"><path d="M ' + s + ' 0 L 0 0 0 ' + s + '" fill="none" stroke="' + v.line + '" stroke-width="1"/></pattern></defs><rect width="400" height="300" fill="' + v.bg + '"/><rect width="400" height="300" fill="url(#p)"/></svg>'
    }

export default function Tool() {
  return <SvgGenTool description='生成可定制的网格背景 SVG。' controls={controls} build={build} />
}
