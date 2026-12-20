import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox } from '../../shared/components/Controls'

function erf(x: number) {
  const sign = x < 0 ? -1 : 1
  const ax = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * ax)
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax)
  return sign * y
}

function cdf(z: number) {
  return 0.5 * (1 + erf(z / Math.SQRT2))
}

function pdf(z: number) {
  return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI)
}

// Acklam 逆正态近似
function invNorm(p: number) {
  if (p <= 0) return -Infinity
  if (p >= 1) return Infinity
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239]
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1]
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783]
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416]
  const pl = 0.02425
  let q: number
  let r: number
  if (p < pl) {
    q = Math.sqrt(-2 * Math.log(p))
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  }
  if (p > 1 - pl) {
    q = Math.sqrt(-2 * Math.log(1 - p))
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  }
  q = p - 0.5
  r = q * q
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
}

const fmt = (n: number, digits = 6) => (Number.isFinite(n) ? n.toFixed(digits).replace(/0+$/, '').replace(/\.$/, '') : '—')

export default function NormalDistTool() {
  const [mu, setMu] = useState('0')
  const [sigma, setSigma] = useState('1')
  const [x, setX] = useState('1.96')
  const [a, setA] = useState('-1')
  const [b, setB] = useState('1')
  const [p, setP] = useState('0.95')

  const m = Number(mu)
  const s = Number(sigma)
  const valid = Number.isFinite(m) && Number.isFinite(s) && s > 0

  const point = useMemo(() => {
    if (!valid) return null
    const xv = Number(x)
    if (!Number.isFinite(xv)) return null
    const z = (xv - m) / s
    const below = cdf(z)
    return { z, below, above: 1 - below, density: pdf(z) / s }
  }, [valid, x, m, s])

  const interval = useMemo(() => {
    if (!valid) return null
    const av = Number(a)
    const bv = Number(b)
    if (!Number.isFinite(av) || !Number.isFinite(bv) || bv <= av) return null
    const zb = (bv - m) / s
    const za = (av - m) / s
    return { za, zb, prob: cdf(zb) - cdf(za) }
  }, [valid, a, b, m, s])

  const quantile = useMemo(() => {
    if (!valid) return null
    const pv = Number(p)
    if (!Number.isFinite(pv) || pv <= 0 || pv >= 1) return null
    const z = invNorm(pv)
    return { z, value: m + s * z }
  }, [valid, p, m, s])

  const curve = useMemo(() => {
    if (!valid) return null
    const from = m - 4 * s
    const to = m + 4 * s
    const steps = 120
    const width = 600
    const height = 150
    const top = pdf(0) / s
    const pts: string[] = []
    for (let i = 0; i <= steps; i++) {
      const xv = from + ((to - from) * i) / steps
      const yv = pdf((xv - m) / s) / s
      pts.push(`${((i / steps) * width).toFixed(1)},${(height - (yv / top) * (height - 14)).toFixed(1)}`)
    }
    const markerX = (() => {
      const xv = Number(x)
      if (!Number.isFinite(xv)) return null
      const ratio = (xv - from) / (to - from)
      if (ratio < 0 || ratio > 1) return null
      return ratio * width
    })()
    return { points: pts.join(' '), markerX, width, height, from, to }
  }, [valid, m, s, x])

  const report = useMemo(() => {
    if (!valid) return 'σ 必须大于 0'
    const lines = [`分布：N(${fmt(m, 4)}, ${fmt(s, 4)}²)`]
    if (point) {
      lines.push(
        `x = ${fmt(Number(x), 4)}`,
        `Z = ${fmt(point.z, 4)}`,
        `密度 f(x) = ${fmt(point.density)}`,
        `P(X ≤ x) = ${(point.below * 100).toFixed(4)}%`,
        `P(X > x) = ${(point.above * 100).toFixed(4)}%`,
      )
    }
    if (interval) {
      lines.push(`P(${fmt(Number(a), 4)} < X < ${fmt(Number(b), 4)}) = ${(interval.prob * 100).toFixed(4)}%`)
    }
    if (quantile) {
      lines.push(`P = ${p} 时 x = ${fmt(quantile.value, 4)}（Z = ${fmt(quantile.z, 4)}）`)
    }
    return lines.join('\n')
  }, [valid, m, s, point, interval, quantile, x, a, b, p])

  return (
    <ToolLayout
      title="正态分布计算"
      description="给均值与标准差，算密度、累积概率、区间概率与分位数，附标准正态曲线"
    >
      <Panel title="分布参数">
        <div className="grid2">
          <Field label="均值 μ">
            <Input value={mu} onChange={setMu} type="number" step={0.1} />
          </Field>
          <Field label="标准差 σ" hint="必须大于 0">
            <Input value={sigma} onChange={setSigma} type="number" step={0.1} min={0.0001} />
          </Field>
        </div>
        {!valid && <div style={{ color: 'var(--danger)', fontSize: 13 }}>标准差需为大于 0 的数字</div>}
      </Panel>

      <Panel title="单点查询">
        <div className="grid2">
          <Field label="x">
            <Input value={x} onChange={setX} type="number" step={0.1} />
          </Field>
          <Field label="结果">
            <div className="mono" style={{ fontSize: 13, paddingTop: 8 }}>
              {point ? `Z = ${fmt(point.z, 4)}　P(X ≤ x) = ${(point.below * 100).toFixed(3)}%` : '—'}
            </div>
          </Field>
        </div>
        {point && (
          <table className="data-table">
            <tbody>
              <tr>
                <th>Z 值</th>
                <td className="mono">{fmt(point.z, 4)}</td>
                <th>概率密度</th>
                <td className="mono">{fmt(point.density)}</td>
              </tr>
              <tr>
                <th>P(X ≤ x)</th>
                <td className="mono">{(point.below * 100).toFixed(4)}%</td>
                <th>P(X &gt; x)</th>
                <td className="mono">{(point.above * 100).toFixed(4)}%</td>
              </tr>
            </tbody>
          </table>
        )}
      </Panel>

      <Panel title="区间概率">
        <div className="grid2">
          <Field label="下限 a">
            <Input value={a} onChange={setA} type="number" step={0.1} />
          </Field>
          <Field label="上限 b">
            <Input value={b} onChange={setB} type="number" step={0.1} />
          </Field>
        </div>
        <div className="mono" style={{ fontSize: 14 }}>
          {interval ? `P(a < X < b) = ${(interval.prob * 100).toFixed(4)}%（Z 从 ${fmt(interval.za, 3)} 到 ${fmt(interval.zb, 3)}）` : '需要一个大于下限的上限'}
        </div>
      </Panel>

      <Panel title="分位数反查">
        <div className="grid2">
          <Field label="累积概率 P" hint="0–1 之间，如 0.95 即 95% 分位">
            <Input value={p} onChange={setP} type="number" min={0.000001} max={0.999999} step={0.01} />
          </Field>
          <Field label="对应 x">
            <div className="mono" style={{ fontSize: 13, paddingTop: 8 }}>
              {quantile ? `${fmt(quantile.value, 4)}　(Z = ${fmt(quantile.z, 4)})` : '—'}
            </div>
          </Field>
        </div>
      </Panel>

      {curve && (
        <Panel title="密度曲线">
          <svg viewBox={`0 0 ${curve.width} ${curve.height + 24}`} style={{ width: '100%', height: 200 }}>
            <line x1={0} y1={curve.height} x2={curve.width} y2={curve.height} stroke="var(--border-strong)" strokeWidth={1} />
            <polyline points={curve.points} fill="none" stroke="var(--accent)" strokeWidth={2} />
            {curve.markerX !== null && (
              <>
                <line x1={curve.markerX} y1={0} x2={curve.markerX} y2={curve.height} stroke="var(--danger)" strokeDasharray="4 3" strokeWidth={1.5} />
                <circle cx={curve.markerX} cy={curve.height} r={3} fill="var(--danger)" />
              </>
            )}
            <text x={4} y={curve.height + 18} fontSize={11} fill="var(--text-muted)">
              μ−4σ
            </text>
            <text x={curve.width / 2 - 10} y={curve.height + 18} fontSize={11} fill="var(--text-muted)">
              μ
            </text>
            <text x={curve.width - 34} y={curve.height + 18} fontSize={11} fill="var(--text-muted)">
              μ+4σ
            </text>
          </svg>
        </Panel>
      )}

      <Panel title="1σ / 2σ / 3σ 法则">
        <table className="data-table">
          <thead>
            <tr>
              <th>区间</th>
              <th>包含概率</th>
              <th>本例实际范围</th>
            </tr>
          </thead>
          <tbody>
            {[1, 2, 3].map(k => (
              <tr key={k}>
                <td>μ ± {k}σ</td>
                <td className="mono">{((cdf(k) - cdf(-k)) * 100).toFixed(4)}%</td>
                <td className="mono">
                  {valid ? `${fmt(m - k * s, 2)} ~ ${fmt(m + k * s, 2)}` : '—'}
                </td>
              </tr>
            ))}
            <tr>
              <td>μ ± 1.96σ</td>
              <td className="mono">95.0000%</td>
              <td className="mono">{valid ? `${fmt(m - 1.96 * s, 2)} ~ ${fmt(m + 1.96 * s, 2)}` : '—'}</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="完整结果">
        <ResultBox value={report} rows={9} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>Z 值即标准分 (x−μ)/σ，表示偏离均值几个标准差。</li>
          <li>累积概率用 erf 近似实现，误差小于 1e-7，与统计表的四位数一致。</li>
          <li>分位数反查用 Acklam 有理近似，极端概率（如 1e-9）精度会下降。</li>
          <li>样本量小或分布明显偏斜时不要直接套正态，先看直方图或用 t 分布。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
