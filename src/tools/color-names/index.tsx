import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

/** CSS 命名颜色（含 CSS Color 4 的 rebeccapurple） */
const NAMED: [string, string][] = [
  ['aliceblue', 'F0F8FF'], ['antiquewhite', 'FAEBD7'], ['aqua', '00FFFF'], ['aquamarine', '7FFFD4'],
  ['azure', 'F0FFFF'], ['beige', 'F5F5DC'], ['bisque', 'FFE4C4'], ['black', '000000'],
  ['blanchedalmond', 'FFEBCD'], ['blue', '0000FF'], ['blueviolet', '8A2BE2'], ['brown', 'A52A2A'],
  ['burlywood', 'DEB887'], ['cadetblue', '5F9EA0'], ['chartreuse', '7FFF00'], ['chocolate', 'D2691E'],
  ['coral', 'FF7F50'], ['cornflowerblue', '6495ED'], ['cornsilk', 'FFF8DC'], ['crimson', 'DC143C'],
  ['cyan', '00FFFF'], ['darkblue', '00008B'], ['darkcyan', '008B8B'], ['darkgoldenrod', 'B8860B'],
  ['darkgray', 'A9A9A9'], ['darkgreen', '006400'], ['darkkhaki', 'BDB76B'], ['darkmagenta', '8B008B'],
  ['darkolivegreen', '556B2F'], ['darkorange', 'FF8C00'], ['darkorchid', '9932CC'], ['darkred', '8B0000'],
  ['darksalmon', 'E9967A'], ['darkseagreen', '8FBC8F'], ['darkslateblue', '483D8B'], ['darkslategray', '2F4F4F'],
  ['darkturquoise', '00CED1'], ['darkviolet', '9400D3'], ['deeppink', 'FF1493'], ['deepskyblue', '00BFFF'],
  ['dimgray', '696969'], ['dodgerblue', '1E90FF'], ['firebrick', 'B22222'], ['floralwhite', 'FFFAF0'],
  ['forestgreen', '228B22'], ['fuchsia', 'FF00FF'], ['gainsboro', 'DCDCDC'], ['ghostwhite', 'F8F8FF'],
  ['gold', 'FFD700'], ['goldenrod', 'DAA520'], ['gray', '808080'], ['green', '008000'],
  ['greenyellow', 'ADFF2F'], ['honeydew', 'F0FFF0'], ['hotpink', 'FF69B4'], ['indianred', 'CD5C5C'],
  ['indigo', '4B0082'], ['ivory', 'FFFFF0'], ['khaki', 'F0E68C'], ['lavender', 'E6E6FA'],
  ['lavenderblush', 'FFF0F5'], ['lawngreen', '7CFC00'], ['lemonchiffon', 'FFFACD'], ['lightblue', 'ADD8E6'],
  ['lightcoral', 'F08080'], ['lightcyan', 'E0FFFF'], ['lightgoldenrodyellow', 'FAFAD2'], ['lightgray', 'D3D3D3'],
  ['lightgreen', '90EE90'], ['lightpink', 'FFB6C1'], ['lightsalmon', 'FFA07A'], ['lightseagreen', '20B2AA'],
  ['lightskyblue', '87CEFA'], ['lightslategray', '778899'], ['lightsteelblue', 'B0C4DE'], ['lightyellow', 'FFFFE0'],
  ['lime', '00FF00'], ['limegreen', '32CD32'], ['linen', 'FAF0E6'], ['magenta', 'FF00FF'],
  ['maroon', '800000'], ['mediumaquamarine', '66CDAA'], ['mediumblue', '0000CD'], ['mediumorchid', 'BA55D3'],
  ['mediumpurple', '9370DB'], ['mediumseagreen', '3CB371'], ['mediumslateblue', '7B68EE'], ['mediumspringgreen', '00FA9A'],
  ['mediumturquoise', '48D1CC'], ['mediumvioletred', 'C71585'], ['midnightblue', '191970'], ['mintcream', 'F5FFFA'],
  ['mistyrose', 'FFE4E1'], ['moccasin', 'FFE4B5'], ['navajowhite', 'FFDEAD'], ['navy', '000080'],
  ['oldlace', 'FDF5E6'], ['olive', '808000'], ['olivedrab', '6B8E23'], ['orange', 'FFA500'],
  ['orangered', 'FF4500'], ['orchid', 'DA70D6'], ['palegoldenrod', 'EEE8AA'], ['palegreen', '98FB98'],
  ['paleturquoise', 'AFEEEE'], ['palevioletred', 'DB7093'], ['papayawhip', 'FFEFD5'], ['peachpuff', 'FFDAB9'],
  ['peru', 'CD853F'], ['pink', 'FFC0CB'], ['plum', 'DDA0DD'], ['powderblue', 'B0E0E6'],
  ['purple', '800080'], ['rebeccapurple', '663399'], ['red', 'FF0000'], ['rosybrown', 'BC8F8F'],
  ['royalblue', '4169E1'], ['saddlebrown', '8B4513'], ['salmon', 'FA8072'], ['sandybrown', 'F4A460'],
  ['seagreen', '2E8B57'], ['seashell', 'FFF5EE'], ['sienna', 'A0522D'], ['silver', 'C0C0C0'],
  ['skyblue', '87CEEB'], ['slateblue', '6A5ACD'], ['slategray', '708090'], ['snow', 'FFFAFA'],
  ['springgreen', '00FF7F'], ['steelblue', '4682B4'], ['tan', 'D2B48C'], ['teal', '008080'],
  ['thistle', 'D8BFD8'], ['tomato', 'FF6347'], ['turquoise', '40E0D0'], ['violet', 'EE82EE'],
  ['wheat', 'F5DEB3'], ['white', 'FFFFFF'], ['whitesmoke', 'F5F5F5'], ['yellow', 'FFFF00'],
  ['yellowgreen', '9ACD32'],
]

const toRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(0, 2), 16),
  parseInt(hex.slice(2, 4), 16),
  parseInt(hex.slice(4, 6), 16),
]

const luminance = (hex: string): number => {
  const channel = (value: number) => {
    const scaled = value / 255
    return scaled <= 0.03928 ? scaled / 12.92 : Math.pow((scaled + 0.055) / 1.055, 2.4)
  }
  const [r, g, b] = toRgb(hex).map(channel)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (hex: string): { white: number; black: number } => {
  const lum = luminance(hex)
  return {
    white: 1.05 / (lum + 0.05),
    black: (lum + 0.05) / 0.05,
  }
}

export default function ColorNamesTool() {
  const [query, setQuery] = useState('')
  const toast = useToast()

  const list = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    return NAMED.filter(([name, hex]) => {
      if (!keyword) return true
      return name.includes(keyword) || hex.toLowerCase().includes(keyword) || `rgb(${toRgb(hex).join(', ')})`.includes(keyword)
    }).map(([name, hex]) => ({ name, hex: `#${hex}`, rgb: `rgb(${toRgb(hex).join(', ')})`, ratio: contrast(hex) }))
  }, [query])

  return (
    <ToolLayout title="颜色名速查" description="CSS 命名颜色全表，含 hex、rgb 与黑白文字对比度，点行即复制">
      <Panel
        title="筛选"
        action={
          <Button variant="ghost" onClick={() => setQuery('')}>
            清空
          </Button>
        }
      >
        <Field label="按名称、hex 或 rgb 搜索">
          <Input value={query} onChange={setQuery} placeholder="例如 blue、f0f8ff、rgba" ariaLabel="搜索颜色" />
        </Field>
        <p className="faint" style={{ marginTop: 10 }}>
          对比度 ≥ 4.5 表示该底色的白字（或黑字）满足 WCAG AA；行右侧两个数字分别是白字、黑字对比度。
        </p>
      </Panel>

      <Panel title={`共 ${list.length} 个颜色`}>
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 64 }}>色块</th>
              <th>名称</th>
              <th>HEX</th>
              <th>RGB</th>
              <th style={{ width: 100 }}>白字</th>
              <th style={{ width: 100 }}>黑字</th>
            </tr>
          </thead>
          <tbody>
            {list.map((item) => (
              <tr
                key={item.name}
                style={{ cursor: 'pointer' }}
                onClick={() => copyText(item.hex).then((ok) => toast(ok ? `已复制 ${item.hex}` : '复制失败', ok ? 'success' : 'error'))}
                title="点击复制 HEX"
              >
                <td>
                  <span
                    style={{
                      display: 'block',
                      width: 26,
                      height: 26,
                      borderRadius: 6,
                      background: item.hex,
                      border: '1px solid var(--border-strong)',
                    }}
                  />
                </td>
                <td className="mono">{item.name}</td>
                <td className="mono">{item.hex}</td>
                <td className="mono faint">{item.rgb}</td>
                <td className="mono" style={{ color: item.ratio.white >= 4.5 ? 'var(--success)' : 'var(--text-muted)' }}>
                  {item.ratio.white.toFixed(2)}
                </td>
                <td className="mono" style={{ color: item.ratio.black >= 4.5 ? 'var(--success)' : 'var(--text-muted)' }}>
                  {item.ratio.black.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && <p className="faint">没有匹配的颜色，试试英文名或 hex 片段。</p>}
      </Panel>
    </ToolLayout>
  )
}
