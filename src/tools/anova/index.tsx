import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, ResultBox, TextBox } from '../../shared/components/Controls'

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

function betacf(a: number, b: number, x: number) {
  const tiny = 1e-300
  let qab = a + b
  let qap = a + 1
  let qam = a - 1
  let c = 1
  let d = 1 - (qab * x) / qap
  if (Math.abs(d) < tiny) d = tiny
  d = 1 / d
  let h = d
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2))
    d = 1 + aa * d
    if (Math.abs(d) < tiny) d = tiny
    c = 1 + aa / c
    if (Math.abs(c) < tiny) c = tiny
    d = 1 / d
    h *= d * c
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2))
    d = 1 + aa * d
    if (Math.abs(d) < tiny) d = tiny
    c = 1 + aa / c
    if (Math.abs(c) < tiny) c = tiny
    d = 1 / d
    const del = d * c
    h *= del
    if (Math.abs(del - 1) < 1e-15) break
  }
  return h
}

// 正则化不完全贝塔 I_x(a,b)
function betai(a: number, b: number, x: number) {
  if (x <= 0) return 0
  if (x >= 1) return 1
  const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x))
  if (x < (a + 1) / (a + b + 2)) return (bt * betacf(a, b, x)) / a
  return 1 - (bt * betacf(b, a, 1 - x)) / b
}

const fPValue = (f: number, d1: number, d2: number) => betai(d2 / 2, d1 / 2, d2 / (d2 + d1 * f))

export default function AnovaTool() {
  const [groupsText, setGroupsText] = useState('24, 26, 23, 25\n28, 30, 29, 31\n22, 23, 21, 24')

  const result = useMemo(() => {
    const groups = groupsText
      .split('\n')
      .map(line =>
        line
          .split(/[\s,，;；]+/)
          .map(item => item.trim())
          .filter(Boolean)
          .map(Number)
      )
      .filter(list => list.length > 0)
    if (groups.length < 2) return null
    if (groups.some(list => list.some(value => !Number.isFinite(value)))) return null
    const all = groups.flat()
    const grand = all.reduce((a, b) => a + b, 0) / all.length
    let ssBetween = 0
    let ssWithin = 0
    const stats = groups.map(list => {
      const mean = list.reduce((a, b) => a + b, 0) / list.length
      const variance = list.reduce((sum, value) => sum + (value - mean) ** 2, 0) / Math.max(1, list.length - 1)
      ssBetween += list.length * (mean - grand) ** 2
      ssWithin += list.reduce((sum, value) => sum + (value - mean) ** 2, 0)
      return { n: list.length, mean, variance, min: Math.min(...list), max: Math.max(...list) }
    })
    const dfBetween = groups.length - 1
    const dfWithin = all.length - groups.length
    if (dfWithin <= 0) return null
    const msBetween = ssBetween / dfBetween
    const msWithin = ssWithin / dfWithin
    const f = msWithin === 0 ? Infinity : msBetween / msWithin
    const p = Number.isFinite(f) ? fPValue(f, dfBetween, dfWithin) : 0
    return { groups: stats, grand, ssBetween, ssWithin, ssTotal: ssBetween + ssWithin, dfBetween, dfWithin, msBetween, msWithin, f, p }
  }, [groupsText])

  const report = useMemo(() => {
    if (!result) return '至少两行数据，每行一组，用逗号或空格分隔'
    const significant = result.p < 0.05
    return [
      `组数 k = ${result.groups.length}，总样本 N = ${result.groups.reduce((a, b) => a + b.n, 0)}`,
      `组间平方和 SSB = ${result.ssBetween.toFixed(4)}（df=${result.dfBetween}）`,
      `组内平方和 SSW = ${result.ssWithin.toFixed(4)}（df=${result.dfWithin}）`,
      `总平方和 SST = ${result.ssTotal.toFixed(4)}`,
      `F(${result.dfBetween}, ${result.dfWithin}) = ${Number.isFinite(result.f) ? result.f.toFixed(4) : '∞'}`,
      `p = ${result.p.toFixed(6)}`,
      significant ? 'p < 0.05，组间均值差异显著，建议继续做事后两两比较' : 'p ≥ 0.05，没有足够证据说明组间均值不同',
    ].join('\n')
  }, [result])

  return (
    <ToolLayout
      title="单因素方差分析"
      description="每行一组数据，一次比较三组以上的均值差异，输出 SSB / SSW / F / p 与各组统计量"
    >
      <Panel title="数据">
        <Field label="分组数据" hint="每行一组，逗号或空格分隔；至少两组">
          <TextBox value={groupsText} onChange={setGroupsText} rows={8} />
        </Field>
      </Panel>

      {result && (
        <>
          <Panel title="方差分析表">
            <table className="data-table">
              <thead>
                <tr>
                  <th>来源</th>
                  <th>平方和 SS</th>
                  <th>自由度 df</th>
                  <th>均方 MS</th>
                  <th>F</th>
                  <th>p</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>组间</td>
                  <td className="mono">{result.ssBetween.toFixed(4)}</td>
                  <td className="mono">{result.dfBetween}</td>
                  <td className="mono">{result.msBetween.toFixed(4)}</td>
                  <td className="mono" rowSpan={2}>
                    {Number.isFinite(result.f) ? result.f.toFixed(4) : '∞'}
                  </td>
                  <td className="mono" rowSpan={2}>
                    {result.p.toFixed(6)}
                  </td>
                </tr>
                <tr>
                  <td>组内</td>
                  <td className="mono">{result.ssWithin.toFixed(4)}</td>
                  <td className="mono">{result.dfWithin}</td>
                  <td className="mono">{result.msWithin.toFixed(4)}</td>
                </tr>
                <tr>
                  <td>总计</td>
                  <td className="mono">{result.ssTotal.toFixed(4)}</td>
                  <td className="mono">{result.dfBetween + result.dfWithin}</td>
                  <td colSpan={3} className="faint">
                    总均值 {result.grand.toFixed(4)}
                  </td>
                </tr>
              </tbody>
            </table>
            <div style={{ marginTop: 10 }}>
              <span className={`chip ${result.p < 0.05 ? '' : 'chip-ok'}`}>{result.p < 0.05 ? 'p < 0.05，差异显著' : 'p ≥ 0.05，差异不显著'}</span>
            </div>
          </Panel>

          <Panel title="各组统计">
            <table className="data-table">
              <thead>
                <tr>
                  <th>组</th>
                  <th>n</th>
                  <th>均值</th>
                  <th>方差</th>
                  <th>范围</th>
                  <th>与总均值差</th>
                </tr>
              </thead>
              <tbody>
                {result.groups.map((group, index) => (
                  <tr key={index}>
                    <td>第 {index + 1} 组</td>
                    <td className="mono">{group.n}</td>
                    <td className="mono">{group.mean.toFixed(3)}</td>
                    <td className="mono">{group.variance.toFixed(3)}</td>
                    <td className="mono">
                      {group.min} ~ {group.max}
                    </td>
                    <td className="mono">{(group.mean - result.grand).toFixed(3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel title="完整结果">
            <ResultBox value={report} rows={9} />
          </Panel>
        </>
      )}

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>单因素 ANOVA 的前提是各组近似正态、方差相近；方差不齐时改用 Welch ANOVA 或 Kruskal–Wallis。</li>
          <li>p 显著只说明「至少有一组不同」，具体哪两组不同需要事后检验（Tukey HSD、Bonferroni）。</li>
          <li>组内均方为 0（组内全相同）时 F 趋于无穷，这时结论已经一目了然，不必看 p。</li>
          <li>别把同一批数据既做 ANOVA 又反复做 t 检验，多重比较会放大第一类错误。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}

