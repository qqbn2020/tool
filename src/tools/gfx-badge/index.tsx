import SvgGenTool, { type SvgGenToolProps } from '../../shared/runtime/SvgGenTool'

const controls: SvgGenToolProps['controls'] = [
  { key: 'left', label: '左侧文字', type: 'text', def: 'status' },
  { key: 'right', label: '右侧文字', type: 'text', def: 'passing' },
  { key: 'color', label: '右侧底色', type: 'color', def: '#4ade80' },
]

const build: SvgGenToolProps['build'] = (v: Record<string, string>) => {
      const l = v.left || 'label', r = v.right || 'value'
      const lw = l.length * 8 + 20, rw = r.length * 8 + 20
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (lw + rw) + ' 28" width="100%" style="max-width:' + (lw + rw) + 'px"><rect width="' + lw + '" height="28" fill="#555"/><rect x="' + lw + '" width="' + rw + '" height="28" fill="' + v.color + '"/><text x="' + (lw / 2) + '" y="19" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#fff">' + l + '</text><text x="' + (lw + rw / 2) + '" y="19" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#fff">' + r + '</text></svg>'
    }

export default function Tool() {
  return <SvgGenTool description='生成带文字的 SVG 徽章标签。' controls={controls} build={build} />
}
