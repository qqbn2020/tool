import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'

type Dim = '2' | '3'

const round = (value: number): string => {
  if (!Number.isFinite(value)) return '—'
  return String(Number(value.toFixed(6)))
}

const fmt = (values: number[]): string => `(${values.map(round).join(', ')})`

export default function VectorTool() {
  const [dim, setDim] = useState<Dim>('3')
  const [a, setA] = useState({ x: '1', y: '2', z: '3' })
  const [b, setB] = useState({ x: '4', y: '-5', z: '6' })

  const { rows, error } = useMemo(() => {
    const parse = (vec: { x: string; y: string; z: string }): number[] | null => {
      const numbers = dim === '2' ? [Number(vec.x), Number(vec.y)] : [Number(vec.x), Number(vec.y), Number(vec.z)]
      return numbers.every((value) => Number.isFinite(value)) ? numbers : null
    }
    const va = parse(a)
    const vb = parse(b)
    if (!va || !vb) return { rows: [] as [string, string][], error: '每个分量都需要是数字' }

    const dot = va.reduce((sum, value, index) => sum + value * vb[index], 0)
    const normA = Math.sqrt(va.reduce((sum, value) => sum + value * value, 0))
    const normB = Math.sqrt(vb.reduce((sum, value) => sum + value * value, 0))
    const sum = va.map((value, index) => value + vb[index])
    const diff = va.map((value, index) => value - vb[index])
    const scale = (vec: number[], k: number) => vec.map((value) => value * k)
    const cosine = normA > 0 && normB > 0 ? dot / (normA * normB) : Number.NaN
    const angle = Number.isNaN(cosine) ? Number.NaN : (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI
    const projection = normB > 0 ? scale(vb, dot / (normB * normB)) : null
    const unitA = normA > 0 ? scale(va, 1 / normA) : null
    const unitB = normB > 0 ? scale(vb, 1 / normB) : null

    const list: [string, string][] = [
      ['向量 a', fmt(va)],
      ['向量 b', fmt(vb)],
      ['a + b', fmt(sum)],
      ['a − b', fmt(diff)],
      ['点积 a·b', round(dot)],
      ['|a|', round(normA)],
      ['|b|', round(normB)],
      ['夹角 θ', Number.isNaN(angle) ? '零向量无夹角' : `${round(angle)}°（余弦 ${round(cosine)}）`],
      ['a 在 b 上的投影', projection ? fmt(projection) : '—'],
      ['a 的单位向量', unitA ? fmt(unitA) : '零向量'],
      ['b 的单位向量', unitB ? fmt(unitB) : '零向量'],
      ['是否垂直', Math.abs(dot) < 1e-9 ? '是（a·b = 0）' : '否'],
      ['是否平行', normA > 0 && normB > 0 && Math.abs(Math.abs(cosine) - 1) < 1e-9 ? '是' : '否'],
    ]
    if (dim === '3') {
      const cross = [
        va[1] * vb[2] - va[2] * vb[1],
        va[2] * vb[0] - va[0] * vb[2],
        va[0] * vb[1] - va[1] * vb[0],
      ]
      const crossNorm = Math.sqrt(cross.reduce((s, value) => s + value * value, 0))
      const area = crossNorm
      list.splice(5, 0, ['叉积 a×b', fmt(cross)])
      list.push(['|a×b|（平行四边形面积）', round(area)])
      list.push(['三角形面积', round(area / 2)])
    }
    return { rows: list, error: '' }
  }, [a, b, dim])

  return (
    <ToolLayout title="向量计算器" description="点积、叉积、夹角、投影、单位化，二维三维都能算">
      <Panel
        title="向量输入"
        action={
          <Segmented
            value={dim}
            onChange={setDim}
            options={[
              { value: '2', label: '二维' },
              { value: '3', label: '三维' },
            ]}
          />
        }
      >
        <div className="grid2">
          <div className="stack">
            <span className="faint">向量 a</span>
            <div className="row">
              <Field label="x" inline>
                <Input value={a.x} onChange={(v) => setA({ ...a, x: v })} type="number" ariaLabel="a 的 x" />
              </Field>
              <Field label="y" inline>
                <Input value={a.y} onChange={(v) => setA({ ...a, y: v })} type="number" ariaLabel="a 的 y" />
              </Field>
              {dim === '3' && (
                <Field label="z" inline>
                  <Input value={a.z} onChange={(v) => setA({ ...a, z: v })} type="number" ariaLabel="a 的 z" />
                </Field>
              )}
            </div>
          </div>
          <div className="stack">
            <span className="faint">向量 b</span>
            <div className="row">
              <Field label="x" inline>
                <Input value={b.x} onChange={(v) => setB({ ...b, x: v })} type="number" ariaLabel="b 的 x" />
              </Field>
              <Field label="y" inline>
                <Input value={b.y} onChange={(v) => setB({ ...b, y: v })} type="number" ariaLabel="b 的 y" />
              </Field>
              {dim === '3' && (
                <Field label="z" inline>
                  <Input value={b.z} onChange={(v) => setB({ ...b, z: v })} type="number" ariaLabel="b 的 z" />
                </Field>
              )}
            </div>
          </div>
        </div>
      </Panel>

      <Panel title="计算结果">
        {error ? (
          <p className="faint">{error}</p>
        ) : (
          <table className="data-table">
            <tbody>
              {rows.map(([label, value]) => (
                <tr key={label}>
                  <td style={{ width: 230 }}>{label}</td>
                  <td className="mono">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </ToolLayout>
  )
}
