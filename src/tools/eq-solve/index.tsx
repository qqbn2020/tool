import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { compile, fmt } from '../../shared/lib/expr'

interface Root {
  text: string
  note?: string
}

const quadraticRoots = (a: number, b: number, c: number): Root[] => {
  if (a === 0) {
    if (b === 0) return c === 0 ? [{ text: '任意实数都是解（0 = 0）' }] : [{ text: '无解（常数不为 0）' }]
    return [{ text: `x = ${fmt(-c / b)}`, note: '一次方程' }]
  }
  const d = b * b - 4 * a * c
  if (d > 0) {
    const sq = Math.sqrt(d)
    const x1 = (-b + sq) / (2 * a)
    const x2 = (-b - sq) / (2 * a)
    return [
      { text: `x₁ = ${fmt(x1, 14)}` },
      { text: `x₂ = ${fmt(x2, 14)}` },
      { text: `判别式 Δ = ${fmt(d)} > 0，两个不等实根` },
    ]
  }
  if (d === 0) {
    return [
      { text: `x₁ = x₂ = ${fmt(-b / (2 * a), 14)}` },
      { text: '判别式 Δ = 0，一个二重实根' },
    ]
  }
  const re = -b / (2 * a)
  const im = Math.sqrt(-d) / (2 * a)
  return [
    { text: `x₁ = ${fmt(re)} + ${fmt(Math.abs(im))}i` },
    { text: `x₂ = ${fmt(re)} − ${fmt(Math.abs(im))}i` },
    { text: `判别式 Δ = ${fmt(d)} < 0，一对共轭复根` },
  ]
}

/** 在 [min,max] 上扫描变号点并用二分法求根 */
function scanRoots(source: string, min: number, max: number): number[] {
  const f = compile(source, ['x'])
  const steps = 4000
  const span = (max - min) / steps
  const roots: number[] = []
  const push = (value: number) => {
    if (!Number.isFinite(value)) return
    if (roots.some((existing) => Math.abs(existing - value) < 1e-6 * Math.max(1, Math.abs(value)))) return
    roots.push(value)
  }
  let previousX = min
  let previousValue = f({ x: min })
  if (Number.isFinite(previousValue) && Math.abs(previousValue) < 1e-12) push(min)
  for (let index = 1; index <= steps; index++) {
    const x = min + span * index
    const value = f({ x })
    if (Number.isFinite(previousValue) && Number.isFinite(value)) {
      if (Math.abs(value) < 1e-12) {
        push(x)
      } else if (previousValue * value < 0) {
        // 二分细化
        let low = previousX
        let high = x
        let lowValue = previousValue
        for (let iteration = 0; iteration < 200; iteration++) {
          const middle = (low + high) / 2
          const middleValue = f({ x: middle })
          if (!Number.isFinite(middleValue)) break
          if (lowValue * middleValue <= 0) high = middle
          else {
            low = middle
            lowValue = middleValue
          }
        }
        const root = (low + high) / 2
        // 排除 1/x 这类无穷间断点
        if (Math.abs(f({ x: root })) < 1e-6) push(root)
      }
    }
    previousX = x
    previousValue = value
  }
  return roots.sort((left, right) => left - right)
}

export default function EqSolveTool() {
  const [mode, setMode] = useState<'quad' | 'numeric'>('quad')
  const [a, setA] = useState('1')
  const [b, setB] = useState('-3')
  const [c, setC] = useState('2')
  const [expr, setExpr] = useState('x^3-2x-5')
  const [min, setMin] = useState('-10')
  const [max, setMax] = useState('10')

  const quadratic = useMemo(() => {
    const na = Number(a)
    const nb = Number(b)
    const nc = Number(c)
    if (![na, nb, nc].every(Number.isFinite)) return { roots: [] as Root[], facts: [] as [string, string][] }
    const roots = quadraticRoots(na, nb, nc)
    const facts: [string, string][] = [
      ['方程', `${na}x² ${nb >= 0 ? '+' : '−'} ${Math.abs(nb)}x ${nc >= 0 ? '+' : '−'} ${Math.abs(nc)} = 0`],
    ]
    if (na !== 0) {
      facts.push(['韦达定理：两根之和', fmt(-nb / na)])
      facts.push(['韦达定理：两根之积', fmt(nc / na)])
      facts.push(['顶点横坐标', fmt(-nb / (2 * na))])
      facts.push(['判别式 Δ', fmt(nb * nb - 4 * na * nc)])
    }
    return { roots, facts }
  }, [a, b, c])

  const numeric = useMemo(() => {
    const lo = Number(min)
    const hi = Number(max)
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return { error: '区间无效：上界需大于下界', roots: [] as number[] }
    try {
      return { error: '', roots: scanRoots(expr, lo, hi) }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '表达式有误', roots: [] as number[] }
    }
  }, [expr, min, max])

  return (
    <ToolLayout title="方程求解" description="二次方程给精确解与韦达定理，任意 f(x)=0 可在区间内扫描出全部实根">
      <Panel
        title="模式"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'quad', label: '一元二次 / 一次' },
              { value: 'numeric', label: '数值求根 f(x)=0' },
            ]}
          />
        }
      >
        {mode === 'quad' ? (
          <>
            <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <Field label="a（x² 系数）" inline>
                <Input value={a} onChange={setA} ariaLabel="二次项系数" />
              </Field>
              <Field label="b（x 系数）" inline>
                <Input value={b} onChange={setB} ariaLabel="一次项系数" />
              </Field>
              <Field label="c（常数项）" inline>
                <Input value={c} onChange={setC} ariaLabel="常数项" />
              </Field>
            </div>
            <div className="stack" style={{ marginTop: 14, gap: 8 }}>
              {quadratic.roots.map((root) => (
                <div key={root.text} className="mono" style={{ fontSize: 15 }}>
                  {root.text}
                  {root.note && <span className="faint" style={{ fontSize: 12, marginLeft: 8 }}>{root.note}</span>}
                </div>
              ))}
            </div>
            <table className="data-table" style={{ marginTop: 14 }}>
              <tbody>
                {quadratic.facts.map(([label, cell]) => (
                  <tr key={label}>
                    <td style={{ width: 200 }}>{label}</td>
                    <td className="mono">{cell}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : (
          <>
            <Field label="方程左侧表达式（令其等于 0），变量用 x" hint="支持 sin cos ln sqrt exp abs ^，常数 pi / e">
              <Input value={expr} onChange={setExpr} ariaLabel="表达式" />
            </Field>
            <div className="row" style={{ gap: 14, flexWrap: 'wrap', marginTop: 12, alignItems: 'flex-end' }}>
              <Field label="扫描下界" inline>
                <Input value={min} onChange={setMin} ariaLabel="下界" />
              </Field>
              <Field label="扫描上界" inline>
                <Input value={max} onChange={setMax} ariaLabel="上界" />
              </Field>
            </div>
            <p className="faint" style={{ marginTop: 10 }}>
              先把区间等分成 4000 段找变号点，再用二分法细化到 1e-12，因此能一次给出多个根；重根（曲线相切不穿过）与无变号的偶重根可能漏判。
            </p>
          </>
        )}
      </Panel>

      {mode === 'numeric' && (
        <Panel title="实根">
          {numeric.error ? (
            <p className="faint">{numeric.error}</p>
          ) : numeric.roots.length === 0 ? (
            <p className="faint">在 [{fmt(Number(min))}, {fmt(Number(max))}] 内没有找到实根。</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 80 }}>序号</th>
                  <th>根 x</th>
                  <th>f(x) 校验</th>
                </tr>
              </thead>
              <tbody>
                {numeric.roots.map((root, index) => {
                  let check = '—'
                  try {
                    check = fmt(compile(expr, ['x'])({ x: root }), 6)
                  } catch {
                    check = '—'
                  }
                  return (
                    <tr key={`${root}-${index}`}>
                      <td>{index + 1}</td>
                      <td className="mono">{fmt(root, 14)}</td>
                      <td className="mono">{check}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </Panel>
      )}

      <Panel title="说明">
        <ResultBox
          value={'二次方程：ax² + bx + c = 0 → x = (−b ± √(b²−4ac)) / 2a\n判别式 Δ > 0 两个不等实根，Δ = 0 二重根，Δ < 0 一对共轭复根。\n数值求根：变号扫描 + 二分法，适用于超越方程（如 x = cos x、e^x = x² 等）。'}
          rows={4}
        />
      </Panel>
    </ToolLayout>
  )
}
