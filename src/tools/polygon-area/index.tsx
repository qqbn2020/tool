import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Point {
  x: number
  y: number
}

const parsePoints = (text: string) => {
  const out: Point[] = []
  const bad: string[] = []
  for (const raw of text.split(/[\n;]+/)) {
    const line = raw.trim()
    if (!line) continue
    const nums = line.match(/-?\d+(?:\.\d+)?/g)
    if (!nums || nums.length < 2) {
      bad.push(line)
      continue
    }
    out.push({ x: Number(nums[0]), y: Number(nums[1]) })
  }
  return { out, bad }
}

const fmt = (v: number) => {
  if (!Number.isFinite(v)) return '—'
  const r = Math.round(v * 10000) / 10000
  return String(r)
}

export default function PolygonAreaTool() {
  const [input, setInput] = useState('0,0\n4,0\n4,3\n0,3')
  const toast = useToast()

  const result = useMemo(() => {
    const { out, bad } = parsePoints(input)
    if (out.length < 3) {
      return { ok: false as const, error: `至少需要 3 个顶点（当前解析到 ${out.length} 个）`, bad }
    }
    let twice = 0
    let perim = 0
    let cx = 0
    let cy = 0
    for (let i = 0; i < out.length; i++) {
      const a = out[i]
      const b = out[(i + 1) % out.length]
      twice += a.x * b.y - b.x * a.y
      perim += Math.hypot(b.x - a.x, b.y - a.y)
      cx += (a.x + b.x) * (a.x * b.y - b.x * a.y)
      cy += (a.y + b.y) * (a.x * b.y - b.x * a.y)
    }
    const area = twice / 2
    const absArea = Math.abs(area)
    const centroid = area === 0 ? { x: NaN, y: NaN } : { x: cx / (3 * twice), y: cy / (3 * twice) }
    const orientation = area > 0 ? '逆时针' : area < 0 ? '顺时针' : '退化（面积为 0）'
    const convex = out.every((_p, i) => {
      const a = out[i]
      const b = out[(i + 1) % out.length]
      const c = out[(i + 2) % out.length]
      const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)
      return cross >= -1e-9
    })
    return { ok: true as const, points: out, bad, area: absArea, signed: area, perim, centroid, orientation, convex }
  }, [input])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`顶点数：${result.points.length}`)
    lines.push(`面积：${fmt(result.area)}`)
    lines.push(`有向面积：${fmt(result.signed)}（${result.orientation}）`)
    lines.push(`周长：${fmt(result.perim)}`)
    lines.push(`形心：(${fmt(result.centroid.x)}, ${fmt(result.centroid.y)})`)
    lines.push(`凸多边形：${result.convex ? '是' : '否（可能自交或为凹多边形）'}`)
    lines.push('')
    lines.push('顶点列表：')
    result.points.forEach((p, i) => lines.push(`  P${i + 1} = (${fmt(p.x)}, ${fmt(p.y)})`))
    lines.push('')
    lines.push('边长：')
    result.points.forEach((p, i) => {
      const q = result.points[(i + 1) % result.points.length]
      lines.push(`  P${i + 1}→P${((i + 1) % result.points.length) + 1} = ${fmt(Math.hypot(q.x - p.x, q.y - p.y))}`)
    })
    if (result.bad.length) lines.push(`\n无法解析的行：${result.bad.join(' | ')}`)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout title="多边形面积与周长" description="每行一个顶点坐标，用鞋带公式求面积、周长、形心与绕向。">
      <Panel title="顶点坐标">
        <Field label="每行一个 x,y" hint="也支持空格、制表符或分号分隔，顺序沿边界依次排列">
          <textarea
            className="mono"
            value={input}
            onChange={e => setInput(e.target.value)}
            rows={9}
            style={{ width: '100%', padding: 10, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)', resize: 'vertical' }}
          />
        </Field>
        <div className="row" style={{ gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          <Button variant="ghost" onClick={() => setInput('0,0\n6,0\n6,4\n3,6\n0,4')}>示例：五边形</Button>
          <Button variant="ghost" onClick={() => setInput('0,0\n4,0\n4,4\n0,4')}>示例：正方形</Button>
          <Button variant="ghost" onClick={() => setInput('0,0\n2,0\n0,2\n2,2')}>示例：自交</Button>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <>
          <Panel title="结果">
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              <span className="chip chip-ok mono">面积 {fmt(result.area)}</span>
              <span className="chip mono">周长 {fmt(result.perim)}</span>
              <span className="chip mono">{result.orientation}</span>
              <span className="chip mono">{result.convex ? '凸多边形' : '凹 / 自交'}</span>
              <span className="chip mono">形心 ({fmt(result.centroid.x)}, {fmt(result.centroid.y)})</span>
            </div>
          </Panel>

          <Panel title="顶点明细">
            <table className="data-table">
              <thead><tr><th>#</th><th>x</th><th>y</th><th>到下一个顶点</th></tr></thead>
              <tbody>
                {result.points.map((p, i) => {
                  const q = result.points[(i + 1) % result.points.length]
                  return (
                    <tr key={i}>
                      <td className="mono">{i + 1}</td>
                      <td className="mono">{fmt(p.x)}</td>
                      <td className="mono">{fmt(p.y)}</td>
                      <td className="mono">{fmt(Math.hypot(q.x - p.x, q.y - p.y))}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Panel>
        </>
      )}

      <Panel
        title="文本结果"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={16} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>面积用鞋带（Shoelace）公式：2A = Σ(xi·yi+1 − xi+1·yi)，取绝对值即面积。</li>
          <li>顶点须沿边界顺序排列；自交多边形（如蝴蝶形）的鞋带结果会互相抵消，只能作为参考。</li>
          <li>有向面积为正表示逆时针，为负表示顺时针，可用来判断绕向。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
