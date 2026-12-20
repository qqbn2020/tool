import SvgGenTool, { type SvgGenToolProps } from '../../shared/runtime/SvgGenTool'

const controls: SvgGenToolProps['controls'] = [
  { key: 'text', label: '装饰文字', type: 'text', def: 'SCAN ME' },
  { key: 'color', label: '边框色', type: 'color', def: '#6366f1' },
]

const build: SvgGenToolProps['build'] = (v: Record<string, string>) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 460" width="100%" style="max-width:400px"><rect width="400" height="460" rx="24" fill="#fff" stroke="' + v.color + '" stroke-width="6"/><rect x="40" y="40" width="320" height="320" fill="#f1f5f9" stroke="' + v.color + '" stroke-width="3"/><text x="200" y="410" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="bold" fill="' + v.color + '">' + (v.text || '') + '</text></svg>'

export default function Tool() {
  return <SvgGenTool description='提示：彩色二维码生成请使用「二维码生成器」；本工具生成装饰边框 SVG。' controls={controls} build={build} />
}
