import SvgGenTool, { type SvgGenToolProps } from '../../shared/runtime/SvgGenTool'

const controls: SvgGenToolProps['controls'] = [
  { key: 'seed', label: '种子字符串', type: 'text', def: 'ToolHub' },
  { key: 'n', label: '网格数', type: 'range', def: '5', min: 3, max: 9 },
  { key: 'color', label: '主色', type: 'color', def: '#6366f1' },
]

const build: SvgGenToolProps['build'] = (v: Record<string, string>) => {
      let h = 0
      const seed = v.seed || 'a'
      for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
      const n = Number(v.n) || 5
      const cell = 400 / n
      let rects = ''
      for (let y = 0; y < n; y++) for (let x = 0; x <= Math.floor(n / 2); x++) {
        h = (h * 1103515245 + 12345) >>> 0
        if (h % 2 === 0) {
          rects += '<rect x="' + (x * cell) + '" y="' + (y * cell) + '" width="' + cell + '" height="' + cell + '" fill="' + v.color + '"/>'
          if (x !== Math.floor(n / 2) || n % 2 === 1) rects += '<rect x="' + ((n - 1 - x) * cell) + '" y="' + (y * cell) + '" width="' + cell + '" height="' + cell + '" fill="' + v.color + '"/>'
        }
      }
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" style="max-width:400px"><rect width="400" height="400" fill="#f1f5f9"/>' + rects + '</svg>'
    }

export default function Tool() {
  return <SvgGenTool description='根据任意字符串生成对称的几何头像图案（Identicon）。' controls={controls} build={build} />
}
