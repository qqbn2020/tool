import SvgGenTool, { type SvgGenToolProps } from '../../shared/runtime/SvgGenTool'

const controls: SvgGenToolProps['controls'] = [
  { key: 'c1', label: '起始色', type: 'color', def: '#6366f1' },
  { key: 'c2', label: '结束色', type: 'color', def: '#ec4899' },
  { key: 'angle', label: '角度', type: 'range', def: '135', min: 0, max: 360 },
]

const build: SvgGenToolProps['build'] = (v: Record<string, string>) => {
      const a = (Number(v.angle) - 90) * Math.PI / 180
      const x1 = (50 - Math.cos(a) * 50).toFixed(1), y1 = (50 - Math.sin(a) * 50).toFixed(1)
      const x2 = (50 + Math.cos(a) * 50).toFixed(1), y2 = (50 + Math.sin(a) * 50).toFixed(1)
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="100%"><defs><linearGradient id="g" x1="' + x1 + '%" y1="' + y1 + '%" x2="' + x2 + '%" y2="' + y2 + '%"><stop offset="0%" stop-color="' + v.c1 + '"/><stop offset="100%" stop-color="' + v.c2 + '"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/></svg>'
    }

export default function Tool() {
  return <SvgGenTool description='生成双色线性渐变背景 SVG。' controls={controls} build={build} />
}
