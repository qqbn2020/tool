import SvgGenTool, { type SvgGenToolProps } from '../../shared/runtime/SvgGenTool'

const controls: SvgGenToolProps['controls'] = [
  { key: 'size', label: '间距', type: 'range', def: '30', min: 10, max: 80 },
  { key: 'r', label: '圆点半径', type: 'range', def: '3', min: 1, max: 15 },
  { key: 'color', label: '圆点色', type: 'color', def: '#94a3b8' },
]

const build: SvgGenToolProps['build'] = (v: Record<string, string>) => {
      const s = Number(v.size) || 30
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="100%"><defs><pattern id="p" width="' + s + '" height="' + s + '" patternUnits="userSpaceOnUse"><circle cx="' + (s / 2) + '" cy="' + (s / 2) + '" r="' + (Number(v.r) || 3) + '" fill="' + v.color + '"/></pattern></defs><rect width="400" height="300" fill="#fff"/><rect width="400" height="300" fill="url(#p)"/></svg>'
    }

export default function Tool() {
  return <SvgGenTool description='生成规则圆点图案背景 SVG。' controls={controls} build={build} />
}
