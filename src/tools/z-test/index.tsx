import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'

const erf = (x: number): number => {
  const sign = x < 0 ? -1 : 1
  const value = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * value)
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))))
  return sign * (1 - poly * Math.exp(-value * value))
}

const cdf = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2))

const Z_ALPHA: Array<[number, number]> = [
  [0.2, 1.2816],
  [0.1, 1.6449],
  [0.05, 1.96],
  [0.02, 2.3263],
  [0.01, 2.5758],
  [0.001, 3.2905],
]

const criticalZ = (alpha: number) => {
  if (alpha >= Z_ALPHA[0][0]) return Z_ALPHA[0][1]
  for (let i = 1; i < Z_ALPHA.length; i++) {
    if (alpha >= Z_ALPHA[i][0]) {
      const [a1, z1] = Z_ALPHA[i - 1]
      const [a2, z2] = Z_ALPHA[i]
      const weight = (Math.log(a1) - Math.log(alpha)) / (Math.log(a1) - Math.log(a2))
      return z1 + (z2 - z1) * weight
    }
  }
  return Z_ALPHA[Z_ALPHA.length - 1][1]
}

export default function ZTestTool() {
  const [mode, setMode] = useState<'summary' | 'data'>('summary')
  const [mean, setMean] = useState('52.3')
  const [mu0, setMu0] = useState('50')
  const [sigma, setSigma] = useState('8')
  const [n, setN] = useState('36')
  const [dataText, setDataText] = useState('52 49 55 51 50 53 48 54 51 50 49 52')
  const [alpha, setAlpha] = useState('0.05')

  const parsed = useMemo(() => {
    if (mode === 'summary') {
      const m = Number(mean)
      const s = Number(sigma)
      const size = Number(n)
      if (!Number.isFinite(m) || !Number.isFinite(s) || !Number.isFinite(size) || s <= 0 || size < 1) return null
      return { m, s, size }
    }
    const values = dataText
      .split(/[\s,;，]+/)
      .filter(Boolean)
      .map(Number)
      .filter(Number.isFinite)
    if (values.length < 2) return null
    const size = values.length
    const m = values.reduce((sum, v) => sum + v, 0) / size
    const variance = values.reduce((sum, v) => sum + (v - m) ** 2, 0) / (size - 1)
    return { m, s: Math.sqrt(variance), size }
  }, [mode, mean, sigma, n, dataText])

  const result = useMemo(() => {
    if (!parsed) return null
    const m0 = Number(mu0)
    const a = Math.max(0.0001, Math.min(0.5, Number(alpha) || 0.05))
    if (!Number.isFinite(m0) || !Number.isFinite(a)) return null
    const se = parsed.s / Math.sqrt(parsed.size)
    const z = (parsed.m - m0) / se
    const pTwo = 2 * (1 - cdf(Math.abs(z)))
    const pGreater = 1 - cdf(z)
    const pLess = cdf(z)
    const crit = criticalZ(a)
    return {
      se,
      z,
      pTwo,
      pGreater,
      pLess,
      alpha: a,
      crit,
      low: parsed.m - crit * se,
      high: parsed.m + crit * se,
      significant: pTwo < a,
      m: parsed.m,
      s: parsed.s,
      size: parsed.size,
      m0,
    }
  }, [parsed, mu0, alpha])

  const report = useMemo(() => {
    if (!result) return '请检查输入：样本量与标准差必须为正数'
    return [
      `样本均值 x̄ = ${result.m.toFixed(4)}，样本量 n = ${result.size}，标准差 σ = ${result.s.toFixed(4)}`,
      `原假设 H0：μ = ${result.m0}；备择假设 H1：μ ≠ ${result.m0}`,
      `标准误 SE = ${result.se.toFixed(4)}`,
      `检验统计量 Z = ${result.z.toFixed(4)}`,
      `p 值（双侧）= ${result.pTwo.toFixed(6)}`,
      `p 值（右侧 μ > μ0）= ${result.pGreater.toFixed(6)}`,
      `p 值（左侧 μ < μ0）= ${result.pLess.toFixed(6)}`,
      `α = ${result.alpha}，双侧临界值 ±${result.crit}`,
      result.significant ? '结论：p < α，拒绝原假设，差异具有统计学意义' : '结论：p ≥ α，不能拒绝原假设',
      `均值 ${((1 - result.alpha) * 100).toFixed(1)}% 置信区间：[${result.low.toFixed(4)}, ${result.high.toFixed(4)}]`,
    ].join('\n')
  }, [result])

  return (
    <ToolLayout
      title="单样本 Z 检验"
      description="比较样本均值与已知标准值的差异是否显著，给出 Z 值与三种 p 值"
    >
      <Panel title="输入方式">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'summary', label: '输入统计量' },
            { value: 'data', label: '粘贴原始数据' },
          ]}
        />
      </Panel>

      <Panel title="数据">
        {mode === 'summary' ? (
          <div className="grid2">
            <Field label="样本均值 x̄">
              <Input value={mean} onChange={setMean} type="number" step={0.1} />
            </Field>
            <Field label="总体标准差 σ">
              <Input value={sigma} onChange={setSigma} type="number" step={0.1} min={0} />
            </Field>
            <Field label="样本量 n">
              <Input value={n} onChange={setN} type="number" min={1} step={1} />
            </Field>
            <Field label="原假设 μ0">
              <Input value={mu0} onChange={setMu0} type="number" step={0.1} />
            </Field>
          </div>
        ) : (
          <>
            <Field label="原始数据" hint="自动算均值与样本标准差">
              <TextBox value={dataText} onChange={setDataText} rows={5} />
            </Field>
            <Field label="原假设 μ0">
              <Input value={mu0} onChange={setMu0} type="number" step={0.1} />
            </Field>
          </>
        )}
        <Field label="显著性水平 α" hint="常用 0.05，严格场景用 0.01">
          <Input value={alpha} onChange={setAlpha} type="number" step={0.01} min={0.001} max={0.5} />
        </Field>
      </Panel>

      {result ? (
        <>
          <Panel
            title="检验结果"
            action={
              <span className="chip" style={{ color: result.significant ? 'var(--success)' : 'var(--text-muted)' }}>
                {result.significant ? '差异显著' : '不显著'}
              </span>
            }
          >
            <div className="mono" style={{ fontSize: 20, padding: '2px 0 10px' }}>
              Z = {result.z.toFixed(4)} · p = {result.pTwo.toFixed(6)}
            </div>
            <table className="data-table">
              <tbody>
                <tr>
                  <th>标准误 SE</th>
                  <td className="mono">{result.se.toFixed(4)}</td>
                  <th>双侧 p</th>
                  <td className="mono">{result.pTwo.toFixed(6)}</td>
                </tr>
                <tr>
                  <th>右侧 p</th>
                  <td className="mono">{result.pGreater.toFixed(6)}</td>
                  <th>左侧 p</th>
                  <td className="mono">{result.pLess.toFixed(6)}</td>
                </tr>
                <tr>
                  <th>临界值 ±</th>
                  <td className="mono">{result.crit}</td>
                  <th>置信区间</th>
                  <td className="mono">
                    [{result.low.toFixed(3)}, {result.high.toFixed(3)}]
                  </td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="完整结论">
            <ResultBox value={report} rows={11} />
          </Panel>
        </>
      ) : (
        <Panel title="输入有误">
          <div style={{ color: 'var(--danger)', fontSize: 14 }}>请检查输入：样本量与标准差必须为正数</div>
        </Panel>
      )}

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>Z 检验要求总体标准差 σ 已知，或样本量足够大（通常 n ≥ 30，此时可用样本标准差近似）。</li>
          <li>σ 未知且样本量小时应改用 t 检验，本项目已有「t 检验」工具。</li>
          <li>p 值不是「原假设为真的概率」，而是原假设成立时出现当前或更极端结果的概率。</li>
          <li>双侧检验看 |Z|，只有事先确定方向才看单侧 p。</li>
          <li>p 值小不等于效应大：样本量很大时，微小差异也会显著，需要同时看置信区间。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
