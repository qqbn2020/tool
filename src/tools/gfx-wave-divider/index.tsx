import SvgGenTool, { type SvgGenToolProps } from '../../shared/runtime/SvgGenTool'

const controls: SvgGenToolProps['controls'] = [
  { key: 'color', label: '波浪色', type: 'color', def: '#6366f1' },
  { key: 'h', label: '波高', type: 'range', def: '20', min: 5, max: 60 },
]

const build: SvgGenToolProps['build'] = (v: Record<string, string>) => {
      const h = Number(v.h) || 20
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 80" width="100%" preserveAspectRatio="none"><path d="M0 40 Q 50 ' + (40 - h) + ' 100 40 T 200 40 T 300 40 T 400 40 L400 80 L0 80 Z" fill="' + v.color + '"/></svg>'
    }

export default function Tool() {
  return <SvgGenTool description='生成 SVG 波浪形分隔线。' controls={controls} build={build} />
}
