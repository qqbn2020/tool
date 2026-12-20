import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'

type Shape = 'sphere' | 'cylinder' | 'cone' | 'cube' | 'box' | 'torus' | 'prism' | 'pyramid'

const SHAPES: Array<{ value: Shape; label: string }> = [
  { value: 'sphere', label: '球' },
  { value: 'cylinder', label: '圆柱' },
  { value: 'cone', label: '圆锥' },
  { value: 'cube', label: '正方体' },
  { value: 'box', label: '长方体' },
  { value: 'torus', label: '圆环' },
  { value: 'prism', label: '正棱柱' },
  { value: 'pyramid', label: '正棱锥' },
]

const n = (value: string, fallback = 1) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const f = (value: number, digits = 4) => {
  if (!Number.isFinite(value)) return '—'
  const rounded = Number(value.toFixed(digits))
  return rounded.toLocaleString('en-US', { maximumFractionDigits: digits })
}

export default function SolidGeometryTool() {
  const [shape, setShape] = useState<Shape>('sphere')
  const [r, setR] = useState('5')
  const [h, setH] = useState('10')
  const [a, setA] = useState('4')
  const [b, setB] = useState('5')
  const [c, setC] = useState('6')
  const [sides, setSides] = useState('6')
  const [R2, setR2] = useState('8')
  const [r2, setSmall] = useState('2')

  const rows = useMemo(() => {
    const out: Array<[string, string]> = []
    const pi = Math.PI
    if (shape === 'sphere') {
      const radius = n(r, 1)
      out.push(['半径 r', f(radius)])
      out.push(['体积 V = 4πr³/3', f((4 / 3) * pi * radius ** 3)])
      out.push(['表面积 S = 4πr²', f(4 * pi * radius ** 2)])
      out.push(['大圆周长 2πr', f(2 * pi * radius)])
      out.push(['大圆面积 πr²', f(pi * radius ** 2)])
    } else if (shape === 'cylinder') {
      const radius = n(r, 1)
      const height = n(h, 1)
      out.push(['底面积 πr²', f(pi * radius ** 2)])
      out.push(['侧面积 2πrh', f(2 * pi * radius * height)])
      out.push(['表面积 2πr(r+h)', f(2 * pi * radius * (radius + height))])
      out.push(['体积 πr²h', f(pi * radius ** 2 * height)])
      out.push(['展开矩形宽 2πr', f(2 * pi * radius)])
    } else if (shape === 'cone') {
      const radius = n(r, 1)
      const height = n(h, 1)
      const slant = Math.sqrt(radius ** 2 + height ** 2)
      out.push(['母线 l = √(r²+h²)', f(slant)])
      out.push(['底面积 πr²', f(pi * radius ** 2)])
      out.push(['侧面积 πrl', f(pi * radius * slant)])
      out.push(['表面积 πr(r+l)', f(pi * radius * (radius + slant))])
      out.push(['体积 πr²h/3', f((pi * radius ** 2 * height) / 3)])
      out.push(['展开扇形圆心角', f((360 * radius) / slant, 2) + '°'])
    } else if (shape === 'cube') {
      const edge = n(a, 1)
      out.push(['棱长 a', f(edge)])
      out.push(['表面积 6a²', f(6 * edge ** 2)])
      out.push(['体积 a³', f(edge ** 3)])
      out.push(['面对角线 a√2', f(edge * Math.SQRT2)])
      out.push(['体对角线 a√3', f(edge * Math.sqrt(3))])
    } else if (shape === 'box') {
      const x = n(a, 1)
      const y = n(b, 1)
      const z = n(c, 1)
      out.push(['表面积 2(ab+bc+ca)', f(2 * (x * y + y * z + z * x))])
      out.push(['体积 abc', f(x * y * z)])
      out.push(['体对角线 √(a²+b²+c²)', f(Math.sqrt(x ** 2 + y ** 2 + z ** 2))])
    } else if (shape === 'torus') {
      const big = n(R2, 2)
      const small = n(r2, 1)
      out.push(['表面积 4π²Rr', f(4 * pi ** 2 * big * small)])
      out.push(['体积 2π²Rr²', f(2 * pi ** 2 * big * small ** 2)])
      out.push(['内径 R−r', f(big - small)])
      out.push(['外径 R+r', f(big + small)])
    } else {
      const edge = n(a, 1)
      const height = n(h, 1)
      const count = Math.max(3, Math.min(64, Math.round(n(sides, 6))))
      const area = (count * edge ** 2) / (4 * Math.tan(pi / count))
      const perimeter = count * edge
      if (shape === 'prism') {
        out.push(['底面积（正 ' + count + ' 边形）', f(area)])
        out.push(['底面周长', f(perimeter)])
        out.push(['侧面积 P·h', f(perimeter * height)])
        out.push(['表面积 2A + Ph', f(2 * area + perimeter * height)])
        out.push(['体积 A·h', f(area * height)])
      } else {
        const apothem = edge / (2 * Math.tan(pi / count))
        const slant = Math.sqrt(height ** 2 + apothem ** 2)
        out.push(['底面积（正 ' + count + ' 边形）', f(area)])
        out.push(['底面周长', f(perimeter)])
        out.push(['斜高 √(h²+m²)', f(slant)])
        out.push(['侧面积 P·l/2', f((perimeter * slant) / 2)])
        out.push(['表面积 A + Pl/2', f(area + (perimeter * slant) / 2)])
        out.push(['体积 A·h/3', f((area * height) / 3)])
      }
    }
    return out
  }, [shape, r, h, a, b, c, sides, R2, r2])

  return (
    <ToolLayout description="算球、圆柱、圆锥、正方体、长方体、圆环、正棱柱与正棱锥的体积、表面积和几何量，长度单位自定（体积为长度的立方）。">
      <Panel title="形状">
        <Segmented value={shape} onChange={value => setShape(value as Shape)} options={SHAPES} />
      </Panel>

      <Panel title="参数">
        {(shape === 'sphere' || shape === 'cylinder' || shape === 'cone') && (
          <div className="grid2">
            <Field label="半径 r">
              <Input value={r} onChange={setR} type="number" min={0.0001} step={0.1} />
            </Field>
            {(shape === 'cylinder' || shape === 'cone') && (
              <Field label="高 h">
                <Input value={h} onChange={setH} type="number" min={0.0001} step={0.1} />
              </Field>
            )}
          </div>
        )}

        {shape === 'cube' && (
          <Field label="棱长 a">
            <Input value={a} onChange={setA} type="number" min={0.0001} step={0.1} />
          </Field>
        )}

        {shape === 'box' && (
          <div className="grid2">
            <Field label="长 a">
              <Input value={a} onChange={setA} type="number" min={0.0001} step={0.1} />
            </Field>
            <Field label="宽 b">
              <Input value={b} onChange={setB} type="number" min={0.0001} step={0.1} />
            </Field>
            <Field label="高 c">
              <Input value={c} onChange={setC} type="number" min={0.0001} step={0.1} />
            </Field>
          </div>
        )}

        {shape === 'torus' && (
          <div className="grid2">
            <Field label="大半径 R（中心到管心）">
              <Input value={R2} onChange={setR2} type="number" min={0.0001} step={0.1} />
            </Field>
            <Field label="小半径 r（管半径）">
              <Input value={r2} onChange={setSmall} type="number" min={0.0001} step={0.1} />
            </Field>
          </div>
        )}

        {(shape === 'prism' || shape === 'pyramid') && (
          <div className="grid2">
            <Field label="底面正多边形边数">
              <Input value={sides} onChange={setSides} type="number" min={3} max={64} step={1} />
            </Field>
            <Field label="底面边长 a">
              <Input value={a} onChange={setA} type="number" min={0.0001} step={0.1} />
            </Field>
            <Field label="高 h">
              <Input value={h} onChange={setH} type="number" min={0.0001} step={0.1} />
            </Field>
          </div>
        )}
      </Panel>

      <Panel title="结果">
        <table className="data-table">
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}>
                <td>{label}</td>
                <td className="mono" style={{ textAlign: 'right' }}>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
