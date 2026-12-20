import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { compile, fmt } from '../../shared/lib/expr'

const SAMPLES: Array<[string, string, string]> = [
  ['x^2', '0', '1'],
  ['sin(x)', '0', 'pi'],
  ['exp(-x^2)', '-2', '2'],
  ['1/x', '1', 'e'],
  ['sqrt(1-x^2)', '-1', '1'],
]

export default function IntegralTool() {
  const [source, setSource] = useState('x^2')
  const [from, setFrom] = useState('0')
  const [to, setTo] = useState('1')
  const [method, setMethod] = useState<'simpson' | 'trapezoid' | 'midpoint'>('simpson')
  const [steps, setSteps] = useState('1000')

  const result = useMemo(() => {
    try {
      const fn = compile(source, ['x'])
      const a = compile(from, [])({})
      const b = compile(to, [])({})
      const nRaw = Math.max(2, Math.min(200000, Math.round(Number(steps) || 1000)))
      const n = method === 'simpson' ? (nRaw % 2 === 0 ? nRaw : nRaw + 1) : nRaw
      const h = (b - a) / n
      if (![a, b].every(Number.isFinite) || !Number.isFinite(h)) return { error: '积分上下限无法解析' }
      if (a === b) return { error: '上下限相同，积分为 0' }
      const f = (x: number) => fn({ x })

      let sum = 0
      if (method === 'trapezoid') {
        sum = (f(a) + f(b)) / 2
        for (let i = 1; i < n; i++) sum += f(a + i * h)
        sum *= h
      } else if (method === 'midpoint') {
        for (let i = 0; i < n; i++) sum += f(a + (i + 0.5) * h)
        sum *= h
      } else {
        sum = f(a) + f(b)
        for (let i = 1; i < n; i++) sum += f(a + i * h) * (i % 2 === 0 ? 2 : 4)
        sum *= h / 3
      }

      // 用两倍分段做一次 Richardson 粗估误差
      const half = method === 'simpson' ? n * 2 : n * 2
      const h2 = (b - a) / half
      let ref = 0
      if (method === 'trapezoid') {
        ref = (f(a) + f(b)) / 2
        for (let i = 1; i < half; i++) ref += f(a + i * h2)
        ref *= h2
      } else if (method === 'midpoint') {
        for (let i = 0; i < half; i++) ref += f(a + (i + 0.5) * h2)
        ref *= h2
      } else {
        ref = f(a) + f(b)
        for (let i = 1; i < half; i++) ref += f(a + i * h2) * (i % 2 === 0 ? 2 : 4)
        ref *= h2 / 3
      }

      const samples: number[] = []
      for (let i = 0; i <= 24; i++) samples.push(f(a + ((b - a) * i) / 24))
      const badSample = samples.some(value => !Number.isFinite(value))
      return {
        value: sum,
        refined: ref,
        delta: Math.abs(ref - sum),
        n,
        h,
        a,
        b,
        samples,
        badSample,
        negative: sum < 0,
      }
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) }
    }
  }, [source, from, to, method, steps])

  const methodName = method === 'simpson' ? '辛普森 1/3' : method === 'trapezoid' ? '梯形法' : '中点法'

  const report = useMemo(() => {
    if ('error' in result) return result.error
    return [
      `∫ from ${fmt(result.a)} to ${fmt(result.b)} of ${source} dx`,
      `方法：${methodName}，分段 n = ${result.n}，步长 h = ${fmt(result.h, 6)}`,
      `积分值 ≈ ${fmt(result.value, 10)}`,
      `双倍分段参考值 ≈ ${fmt(result.refined, 10)}`,
      `两次结果差 ≈ ${fmt(result.delta, 3)}（可作为误差的量级参考）`,
      result.badSample ? '注意：区间内存在函数无定义或发散的点，数值可能不可信。' : '',
      result.negative ? '结果为负说明该区间内函数整体位于 x 轴下方（或下方面积更大）。' : '',
    ]
      .filter(Boolean)
      .join('\n')
  }, [result, methodName, source])

  const curve = useMemo(() => {
    if ('error' in result || !result.samples.length) return null
    const values = result.samples
    const min = Math.min(...values, 0)
    const max = Math.max(...values, 0)
    const span = max - min || 1
    const width = 560
    const height = 180
    const points = values
      .map((value, index) => `${(index / (values.length - 1)) * width},${height - ((value - min) / span) * height}`)
      .join(' ')
    const zeroY = height - ((0 - min) / span) * height
    return { points, zeroY, width, height }
  }, [result])

  return (
    <ToolLayout
      title="数值积分"
      description="输入函数与区间，用辛普森等三种方法算定积分，并用双倍分段互校误差"
    >
      <Panel title="函数与区间">
        <Field label="被积函数 f(x)" hint="支持 sin、cos、ln、exp、sqrt、pi、e 等">
          <Input value={source} onChange={setSource} placeholder="x^2" />
        </Field>
        <div className="grid2">
          <Field label="下限 a">
            <Input value={from} onChange={setFrom} placeholder="0" />
          </Field>
          <Field label="上限 b">
            <Input value={to} onChange={setTo} placeholder="1" />
          </Field>
        </div>
        <Field label="方法">
          <Segmented
            value={method}
            onChange={setMethod}
            options={[
              { value: 'simpson', label: '辛普森' },
              { value: 'trapezoid', label: '梯形' },
              { value: 'midpoint', label: '中点' },
            ]}
          />
        </Field>
        <Field label="分段数" hint="辛普森要求偶数，奇数会自动加一">
          <Input value={steps} onChange={setSteps} type="number" min={2} max={200000} step={100} />
        </Field>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {SAMPLES.map(([expr, a, b]) => (
            <button
              key={expr}
              type="button"
              className="chip"
              style={{ cursor: 'pointer', border: '1px solid var(--border)' }}
              onClick={() => {
                setSource(expr)
                setFrom(a)
                setTo(b)
              }}
            >
              {expr} · [{a}, {b}]
            </button>
          ))}
        </div>
      </Panel>

      {"error" in result ? (
        <Panel title="无法计算">
          <div style={{ color: 'var(--danger)', fontSize: 14 }}>{result.error}</div>
        </Panel>
      ) : (
        <>
          <Panel title="结果" action={<span className="chip">n = {result.n}</span>}>
            <div className="mono" style={{ fontSize: 22, padding: '2px 0 8px' }}>
              ≈ {fmt(result.value, 10)}
            </div>
            <table className="data-table">
              <tbody>
                <tr>
                  <th>双倍分段值</th>
                  <td className="mono">{fmt(result.refined, 10)}</td>
                  <th>两次差值</th>
                  <td className="mono">{fmt(result.delta, 3)}</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          {curve && (
            <Panel title="采样曲线">
              <svg viewBox={`0 0 ${curve.width} ${curve.height}`} style={{ width: '100%', height: 190 }}>
                <line x1={0} y1={curve.zeroY} x2={curve.width} y2={curve.zeroY} stroke="var(--border-strong)" strokeWidth={1} />
                <polyline points={curve.points} fill="none" stroke="var(--accent)" strokeWidth={2} />
              </svg>
              <div className="faint" style={{ fontSize: 12 }}>
                在 [a, b] 上均匀采 25 个点连成的形状，仅用于肉眼判断单调性与是否有尖点。
              </div>
            </Panel>
          )}

          <Panel title="完整结果">
            <ResultBox value={report ?? ""} rows={9} />
          </Panel>
        </>
      )}

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>辛普森 1/3 法对不超过三次的多项式精确成立，同样分段数下精度通常高于梯形法一个数量级。</li>
          <li>梯形法误差随 h² 下降，中点法同阶但常数更小，辛普森随 h⁴ 下降。</li>
          <li>被积函数在区间内有极点（如 1/x 跨过 0）时结果没有意义，工具会在采样中发现并提示。</li>
          <li>被积函数振荡剧烈或区间很长时，需要显著加大分段数，或先换元再积。</li>
          <li>本工具做的是数值近似，解析原函数与精确值请用符号计算。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
