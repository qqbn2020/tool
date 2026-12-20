import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented, TextBox } from '../../shared/components/Controls'

const lnGamma = (x: number): number => {
  const cof = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]
  let y = x
  const tmp = x + 5.5 - (x + 0.5) * Math.log(x + 5.5)
  let ser = 1.000000000190015
  for (const coefficient of cof) {
    y += 1
    ser += coefficient / y
  }
  return -tmp + Math.log((2.5066282746310005 * ser) / x)
}

const betacf = (a: number, b: number, x: number): number => {
  const tiny = 1e-30
  let c = 1
  let d = 1 - ((a + b) * x) / (a + 1)
  if (Math.abs(d) < tiny) d = tiny
  d = 1 / d
  let h = d
  for (let m = 1; m <= 200; m++) {
    const m2 = 2 * m
    let aa = (m * (b - m) * x) / ((a + m2 - 1) * (a + m2))
    d = 1 + aa * d
    if (Math.abs(d) < tiny) d = tiny
    c = 1 + aa / c
    if (Math.abs(c) < tiny) c = tiny
    d = 1 / d
    h *= d * c
    aa = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + m2 + 1))
    d = 1 + aa * d
    if (Math.abs(d) < tiny) d = tiny
    c = 1 + aa / c
    if (Math.abs(c) < tiny) c = tiny
    d = 1 / d
    const del = d * c
    h *= del
    if (Math.abs(del - 1) < 3e-9) break
  }
  return h
}

const betaInc = (a: number, b: number, x: number): number => {
  if (x <= 0) return 0
  if (x >= 1) return 1
  const front = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x))
  return x < (a + 1) / (a + b + 2) ? (front * betacf(a, b, x)) / a : 1 - (front * betacf(b, a, 1 - x)) / b
}

const tTwoTailed = (t: number, df: number): number => betaInc(df / 2, 0.5, df / (df + t * t))

const stats = (values: number[]) => {
  const n = values.length
  const mean = values.reduce((acc, value) => acc + value, 0) / n
  const variance = n > 1 ? values.reduce((acc, value) => acc + (value - mean) ** 2, 0) / (n - 1) : 0
  return { n, mean, sd: Math.sqrt(variance) }
}

const parse = (raw: string): number[] =>
  raw
    .split(/[\s,，;；]+/)
    .filter(Boolean)
    .map(Number)

const fmt = (value: number, digits = 6): string => (Number.isFinite(value) ? String(Number(value.toFixed(digits))) : '—')

export default function TTestTool() {
  const [mode, setMode] = useState<'one' | 'two'>('one')
  const [sampleA, setSampleA] = useState('72, 68, 75, 79, 71, 66, 74, 77, 70, 73')
  const [sampleB, setSampleB] = useState('80, 76, 82, 78, 85, 79, 83, 81, 77, 84')
  const [mu0, setMu0] = useState('70')

  const out = useMemo(() => {
    const a = parse(sampleA)
    if (a.length < 2 || a.some((value) => !Number.isFinite(value))) return { error: '样本 A 至少要 2 个数字' }
    const sa = stats(a)
    if (mode === 'one') {
      const target = Number(mu0)
      if (!Number.isFinite(target)) return { error: '请填写对比的总体均值 μ₀' }
      const se = sa.sd / Math.sqrt(sa.n)
      const t = (sa.mean - target) / se
      const df = sa.n - 1
      const p = tTwoTailed(t, df)
      const d = sa.n > 0 ? (sa.mean - target) / sa.sd : 0
      return {
        error: '',
        rows: [
          ['样本量 n', String(sa.n)],
          ['样本均值', fmt(sa.mean, 4)],
          ['样本标准差 s', fmt(sa.sd, 4)],
          ['标准误 SE', fmt(se, 4)],
          ['对比均值 μ₀', fmt(target, 4)],
          ['t 值', fmt(t, 4)],
          ['自由度 df', String(df)],
          ['双侧 p 值', fmt(p, 6)],
          ['单侧 p 值', fmt(p / 2, 6)],
          ['95% 置信区间', `${fmt(sa.mean - 2.262 * se, 4)} ~ ${fmt(sa.mean + 2.262 * se, 4)}（df=9 的 t 临界值 2.262）`],
          ['效应量 Cohen d', fmt(d, 4)],
          ['结论（α=0.05）', p < 0.05 ? '拒绝原假设：样本均值与 μ₀ 差异显著' : '不能拒绝原假设：差异不显著'],
        ] as [string, string][],
      }
    }
    const b = parse(sampleB)
    if (b.length < 2 || b.some((value) => !Number.isFinite(value))) return { error: '样本 B 至少要 2 个数字' }
    const sb = stats(b)
    const pooled = ((sa.n - 1) * sa.sd ** 2 + (sb.n - 1) * sb.sd ** 2) / (sa.n + sb.n - 2)
    const se = Math.sqrt(pooled * (1 / sa.n + 1 / sb.n))
    const t = (sa.mean - sb.mean) / se
    const df = sa.n + sb.n - 2
    const p = tTwoTailed(t, df)
    const d = Math.sqrt(pooled) === 0 ? 0 : (sa.mean - sb.mean) / Math.sqrt(pooled)
    return {
      error: '',
      rows: [
        ['样本 A', `n=${sa.n}，均值 ${fmt(sa.mean, 4)}，s=${fmt(sa.sd, 4)}`],
        ['样本 B', `n=${sb.n}，均值 ${fmt(sb.mean, 4)}，s=${fmt(sb.sd, 4)}`],
        ['均值差', fmt(sa.mean - sb.mean, 4)],
        ['合并方差', fmt(pooled, 4)],
        ['标准误 SE', fmt(se, 4)],
        ['t 值', fmt(t, 4)],
        ['自由度 df', String(df)],
        ['双侧 p 值', fmt(p, 6)],
        ['单侧 p 值', fmt(p / 2, 6)],
        ['效应量 Cohen d', fmt(d, 4)],
        ['结论（α=0.05）', p < 0.05 ? '两组差异显著' : '两组差异不显著'],
      ] as [string, string][],
    }
  }, [mode, sampleA, sampleB, mu0])

  return (
    <ToolLayout title="t 检验" description="两组数一贴，直接算出 t 值、p 值与效应量；p 值按 t 分布精确积分，不用查表">
      <Panel
        title="数据"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'one', label: '单样本' },
              { value: 'two', label: '双样本' },
            ]}
          />
        }
      >
        <Field label={mode === 'one' ? '样本数据' : '样本 A'} hint="空格或逗号分隔">
          <TextBox value={sampleA} onChange={setSampleA} rows={3} placeholder="72 68 75" />
        </Field>
        {mode === 'one' ? (
          <div style={{ marginTop: 12 }}>
            <Field label="对比的总体均值 μ₀" inline>
              <Input value={mu0} onChange={setMu0} type="number" step={0.1} ariaLabel="总体均值" />
            </Field>
          </div>
        ) : (
          <div style={{ marginTop: 12 }}>
            <Field label="样本 B" hint="与 A 独立">
              <TextBox value={sampleB} onChange={setSampleB} rows={3} placeholder="80 76 82" />
            </Field>
          </div>
        )}
      </Panel>

      {out.error ? (
        <Panel title="无法计算">
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        </Panel>
      ) : (
        <Panel title="结果">
          <table className="data-table">
            <tbody>
              {out.rows?.map(([label, value]) => (
                <tr key={label}>
                  <td style={{ width: 190 }}>{label}</td>
                  <td className="mono">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="faint" style={{ marginTop: 10 }}>
            p 值用不完全 beta 函数对 t 分布做连续积分（与 R 的 t.test 同源），结果比查临界值表精确；样本量小、分布严重偏斜时先看图再下结论。
          </p>
        </Panel>
      )}
    </ToolLayout>
  )
}
