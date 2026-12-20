import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'
import styles from './prob-dist.module.css'

type Dist = 'normal' | 'binomial' | 'poisson'

/** Abramowitz & Stegun 7.1.26 误差函数近似 */
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1
  const value = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * value)
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-value * value)
  return sign * y
}

const normalCdf = (x: number, mu: number, sigma: number): number =>
  0.5 * (1 + erf((x - mu) / (sigma * Math.SQRT2)))

/** Acklam 正态分位数近似，误差 < 1.15e-9 */
function normalQuantile(p: number): number {
  if (p <= 0 || p >= 1) return Number.NaN
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239]
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1]
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783]
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416]
  const pLow = 0.02425
  const pHigh = 1 - pLow
  let q: number
  let r: number
  if (p < pLow) {
    q = Math.sqrt(-2 * Math.log(p))
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    )
  }
  if (p > pHigh) {
    q = Math.sqrt(-2 * Math.log(1 - p))
    return (
      -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    )
  }
  q = p - 0.5
  r = q * q
  return (
    (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
    (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
  )
}

function combination(n: number, k: number): number {
  if (k < 0 || k > n) return 0
  let result = 1
  for (let index = 1; index <= k; index++) result = (result * (n - k + index)) / index
  return result
}

const factorial = (n: number): number => {
  let result = 1
  for (let index = 2; index <= n; index++) result *= index
  return result
}

const binomialPmf = (k: number, n: number, p: number): number =>
  combination(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k)

const binomialCdf = (k: number, n: number, p: number): number => {
  let sum = 0
  for (let index = 0; index <= Math.floor(k); index++) sum += binomialPmf(index, n, p)
  return Math.min(1, sum)
}

const poissonPmf = (k: number, lambda: number): number =>
  (Math.pow(lambda, k) * Math.exp(-lambda)) / factorial(k)

const poissonCdf = (k: number, lambda: number): number => {
  let sum = 0
  for (let index = 0; index <= Math.floor(k); index++) sum += poissonPmf(index, lambda)
  return Math.min(1, sum)
}

const format = (value: number): string => {
  if (!Number.isFinite(value)) return '—'
  if (value !== 0 && Math.abs(value) < 1e-6) return value.toExponential(6)
  return String(Number(value.toPrecision(8)))
}

export default function ProbDistTool() {
  const [dist, setDist] = useState<Dist>('normal')
  const [mu, setMu] = useState('0')
  const [sigma, setSigma] = useState('1')
  const [n, setN] = useState('20')
  const [p, setP] = useState('0.5')
  const [lambda, setLambda] = useState('4')
  const [x, setX] = useState('1')
  const [x2, setX2] = useState('2')
  const [quantile, setQuantile] = useState('0.95')

  const { rows, error } = useMemo(() => {
    const xv = Number(x)
    const x2v = Number(x2)
    const q = Number(quantile)
    if (!Number.isFinite(xv)) return { rows: [] as [string, string][], error: 'x 需要是数字' }

    if (dist === 'normal') {
      const m = Number(mu)
      const s = Number(sigma)
      if (!Number.isFinite(m) || !Number.isFinite(s) || s <= 0) {
        return { rows: [], error: '均值需为数字，标准差需大于 0' }
      }
      const pdf = Math.exp(-((xv - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI))
      const cdf = normalCdf(xv, m, s)
      const range =
        Number.isFinite(x2v) && x2v > xv ? normalCdf(x2v, m, s) - cdf : Number.NaN
      return {
        error: '',
        rows: [
          ['密度 f(x)', format(pdf)],
          ['累计 P(X ≤ x)', format(cdf)],
          ['P(X > x)', format(1 - cdf)],
          ['P(x < X < x₂)', Number.isFinite(range) ? format(range) : 'x₂ 需大于 x'],
          ['均值 / 标准差', `${format(m)} / ${format(s)}`],
          ['方差', format(s * s)],
          [`分位数 q=${quantile}`, q > 0 && q < 1 ? format(m + s * normalQuantile(q)) : 'q 需在 0–1 之间'],
          ['±1σ 覆盖概率', '68.27%'],
          ['±2σ 覆盖概率', '95.45%'],
          ['±3σ 覆盖概率', '99.73%'],
        ],
      }
    }

    if (dist === 'binomial') {
      const trials = Number(n)
      const prob = Number(p)
      if (!Number.isInteger(trials) || trials < 0 || trials > 2000) {
        return { rows: [], error: '试验次数 n 需是 0–2000 的整数' }
      }
      if (!(prob >= 0 && prob <= 1)) return { rows: [], error: '成功概率 p 需在 0–1 之间' }
      const k = Math.round(xv)
      if (k < 0 || k > trials) return { rows: [], error: `x 需在 0–${trials} 之间` }
      return {
        error: '',
        rows: [
          ['P(X = k)', format(binomialPmf(k, trials, prob))],
          ['P(X ≤ k)', format(binomialCdf(k, trials, prob))],
          ['P(X > k)', format(1 - binomialCdf(k, trials, prob))],
          ['P(X ≥ k)', format(1 - binomialCdf(k - 1, trials, prob))],
          ['均值 np', format(trials * prob)],
          ['方差 np(1−p)', format(trials * prob * (1 - prob))],
          ['标准差', format(Math.sqrt(trials * prob * (1 - prob)))],
          ['n / k / p', `${trials} / ${k} / ${prob}`],
        ],
      }
    }

    const l = Number(lambda)
    if (!Number.isFinite(l) || l <= 0) return { rows: [], error: 'λ 需大于 0' }
    const k = Math.floor(xv)
    if (k < 0) return { rows: [], error: 'x 需为非负整数' }
    return {
      error: '',
      rows: [
        ['P(X = k)', format(poissonPmf(k, l))],
        ['P(X ≤ k)', format(poissonCdf(k, l))],
        ['P(X > k)', format(1 - poissonCdf(k, l))],
        ['P(X ≥ k)', format(1 - poissonCdf(k - 1, l))],
        ['均值 / 方差', `${format(l)} / ${format(l)}`],
        ['标准差', format(Math.sqrt(l))],
        ['k', String(k)],
      ],
    }
  }, [dist, mu, sigma, n, p, lambda, x, x2, quantile])

  return (
    <ToolLayout title="概率分布计算器" description="正态、二项、泊松的密度、累计概率与分位数，全部本地数值计算">
      <Panel
        title="分布类型"
        action={
          <Segmented
            value={dist}
            onChange={setDist}
            options={[
              { value: 'normal', label: '正态' },
              { value: 'binomial', label: '二项' },
              { value: 'poisson', label: '泊松' },
            ]}
          />
        }
      >
        <div className={styles.fields}>
          {dist === 'normal' && (
            <>
              <Field label="均值 μ">
                <Input value={mu} onChange={setMu} type="number" ariaLabel="均值" />
              </Field>
              <Field label="标准差 σ">
                <Input value={sigma} onChange={setSigma} type="number" ariaLabel="标准差" />
              </Field>
            </>
          )}
          {dist === 'binomial' && (
            <>
              <Field label="试验次数 n">
                <Input value={n} onChange={setN} type="number" ariaLabel="试验次数" />
              </Field>
              <Field label="成功概率 p">
                <Input value={p} onChange={setP} type="number" ariaLabel="成功概率" />
              </Field>
            </>
          )}
          {dist === 'poisson' && (
            <Field label="λ（单位时间平均次数）">
              <Input value={lambda} onChange={setLambda} type="number" ariaLabel="泊松参数 lambda" />
            </Field>
          )}
          <Field label={dist === 'normal' ? 'x' : 'x = k（次数）'}>
            <Input value={x} onChange={setX} type="number" ariaLabel="x" />
          </Field>
          {dist === 'normal' && (
            <>
              <Field label="x₂（区间上界）">
                <Input value={x2} onChange={setX2} type="number" ariaLabel="x2" />
              </Field>
              <Field label="分位数 q（0–1）">
                <Input value={quantile} onChange={setQuantile} type="number" ariaLabel="分位数" />
              </Field>
            </>
          )}
        </div>
      </Panel>

      <Panel title="计算结果">
        {error ? (
          <div className={styles.error}>{error}</div>
        ) : (
          <div className={styles.rows}>
            {rows.map(([label, value]) => (
              <div key={label} className={styles.row}>
                <span className={styles.label}>{label}</span>
                <span className={styles.value}>{value}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
