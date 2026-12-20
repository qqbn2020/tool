import SvgGenTool, { type SvgGenToolProps } from '../../shared/runtime/SvgGenTool'

const controls: SvgGenToolProps['controls'] = [
  { key: 'text', label: '文字', type: 'text', def: 'TH' },
  { key: 'bg', label: '背景色', type: 'color', def: '#6366f1' },
  { key: 'fg', label: '文字色', type: 'color', def: '#ffffff' },
]

const build: SvgGenToolProps['build'] = (v: Record<string, string>) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="100%" style="max-width:200px"><circle cx="100" cy="100" r="100" fill="' + v.bg + '"/><text x="100" y="100" text-anchor="middle" dominant-baseline="central" font-family="sans-serif" font-size="80" font-weight="bold" fill="' + v.fg + '">' + (v.text || '?').slice(0, 2) + '</text></svg>'

export default function Tool() {
  return <SvgGenTool description='根据文字生成圆形首字母头像 SVG。' controls={controls} build={build} />
}
