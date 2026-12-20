import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'

function logGamma(z: number): number {
  const g = [
    676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ]
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z)
  z -= 1
  let x = 0.99999999999980993
  for (let i = 0; i < g.length; i++) x += g[i] / (z + i + 1)
  const t = z + g.length - 0.5
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x)
}

// 正则化下不完全伽马 P(a,x)
function gammaP(a: number, x: number) {
  if (x <= 0) return 0
  if (x < a + 1) {
    let sum = 1 / a
    let term = sum
    for (let n = 1; n < 500; n++) {
      term *= x / (a + n)
      sum += term
      if (Math.abs(term) < Math.abs(sum) * 1e-15) break
    }
    return sum * Math.exp(-x + a * Math.log(x) - logGamma(a))
  }
  // 用连分式计算 Q(a,x)
  const tiny = 1e-300
  let b = x + 1 - a
  let c = 1 / tiny
  let d = 1 / b
  let h = d
  for (let i = 1; i < 500; i++) {
    const an = -i * (i - a)
    b += 2
    d = an * d + b
    if (Math.abs(d) < tiny) d = tiny
    c = b + an / c
    if (Math.abs(c) < tiny) c = tiny
    d = 1 / d
    const del = d * c
    h *= del
    if (Math.abs(del - 1) < 1e-15) break
  }
  const q = Math.exp(-x + a * Math.log(x) - logGamma(a)) * h
  return 1 - q
}

const chiSquareP = (x: number, df: number) => 1 - gammaP(df / 2, x / 2)

const parse = (text: string) =>
  text
    .split(/[\s,，;；]+/)
    .map(item => item.trim())
    .filter(Boolean)
    .map(Number)

export default function ChiSquareTool() {
  const [observed, setObserved] = useState('18, 22, 15, 25, 20')
  const [expected, setExpected] = useState('')
  const [alpha, setAlpha] = useState('0.05')

  const result = useMemo(() => {
    const obs = parse(observed)
    if (obs.length < 2 || obs.some(value => !Number.isFinite(value) || value < 0)) return null
    const total = obs.reduce((a, b) => a + b, 0)
    if (total <= 0) return null
    const rawExpected = parse(expected)
    const exp =
      rawExpected.length === obs.length && rawExpected.every(value => value > 0)
        ? rawExpected
        : obs.map(() => total / obs.length)
    const scaled = rawExpected.length === obs.length ? exp.map(value => (value / exp.reduce((a, b) => a + b, 0)) * total) : exp
    let chi = 0
    const rows = obs.map((value, index) => {
      const e = scaled[index]
      const contribution = ((value - e) * (value - e)) / e
      chi += contribution
      return { value, expected: e, contribution }
    })
    const df = obs.length - 1
    const p = chiSquareP(chi, df)
    const a = Number(alpha) > 0 && Number(alpha) < 1 ? Number(alpha) : 0.05
    return { chi, df, p, rows, total, reject: p < a, alpha: a }
  }, [observed, expected, alpha])

  const report = useMemo(() => {
    if (!result) return '至少填 2 个观测值，且都为正数'
    return [
      `观测总数 N = ${result.total}`,
      `χ² = ${result.chi.toFixed(4)}`,
      `自由度 df = ${result.df}`,
      `p = ${result.p.toFixed(6)}`,
      result.reject
        ? `p < ${result.alpha}，拒绝原假设：观测分布与期望分布差异显著`
        : `p ≥ ${result.alpha}，不拒绝原假设：没有足够证据说明分布不同`,
    ].join('\n')
  }, [result])

  return (
    <ToolLayout
      title="卡方检验"
      description="适合度检验：判断实际观测频数是否符合某个期望分布，输出 χ²、自由度与 p 值"
    >
      <Panel title="数据">
        <Field label="观测频数" hint="逗号或空格分隔，如 18, 22, 15, 25, 20">
          <TextBox value={observed} onChange={setObserved} rows={3} />
        </Field>
        <Field label="期望频数 / 比例（可留空）" hint="留空按均匀分布；填比例会自动按总数缩放">
          <TextBox value={expected} onChange={setExpected} rows={2} placeholder="如 1,1,1,1,1 或 20,20,20,20,20" />
        </Field>
        <Field label="显著性水平 α">
          <Input value={alpha} onChange={setAlpha} type="number" min={0.001} max={0.5} step={0.01} />
        </Field>
      </Panel>

      {result && (
        <>
          <Panel title="结果" action={<span className={`chip ${result.reject ? '' : 'chip-ok'}`}>{result.reject ? '差异显著' : '差异不显著'}</span>}>
            <table className="data-table">
              <tbody>
                <tr>
                  <th>χ²</th>
                  <td className="mono">{result.chi.toFixed(4)}</td>
                  <th>自由度</th>
                  <td className="mono">{result.df}</td>
                </tr>
                <tr>
                  <th>p 值</th>
                  <td className="mono">{result.p.toFixed(6)}</td>
                  <th>结论</th>
                  <td>{result.reject ? `拒绝 H₀（p < ${result.alpha}）` : `不拒绝 H₀（p ≥ ${result.alpha}）`}</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="逐项贡献">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>观测 O</th>
                  <th>期望 E</th>
                  <th>O−E</th>
                  <th>(O−E)²/E</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row, index) => (
                  <tr key={index}>
                    <td>{index + 1}</td>
                    <td className="mono">{row.value}</td>
                    <td className="mono">{row.expected.toFixed(2)}</td>
                    <td className="mono">{(row.value - row.expected).toFixed(2)}</td>
                    <td className="mono">{row.contribution.toFixed(4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
              贡献最大的那一行就是「偏离期望最多」的类别，排查业务原因从它开始。
            </div>
          </Panel>

          <Panel title="完整结果">
            <ResultBox value={report} rows={6} />
          </Panel>
        </>
      )}

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>适合度检验的自由度是「类别数 − 1」；如果期望分布是从样本估出来的参数（如拟合泊松），还要再减估计的参数个数。</li>
          <li>每个类别的期望频数应 ≥ 5，否则要合并相邻类别，或改用精确检验。</li>
          <li>p 值只是「差异是否可用随机波动解释」，不等于效应大小，样本极大时微小差异也会显著。</li>
          <li>只做适合度检验；2×2 独立性与列联表的期望频数需要另一套输入方式。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}

