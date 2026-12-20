import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { compile, fmt } from '../../shared/lib/expr'
import { Field, Input, ResultBox } from '../../shared/components/Controls'

const SAMPLES: Array<[string, string, string]> = [
  ['x^2', '2', '-3'],
  ['sin(x)', '0', '0'],
  ['x^3-3x', '1', '-2'],
  ['exp(-x^2)', '1', '0'],
  ['ln(x)', '1', '0.5'],
]

export default function DerivativeTool() {
  const [source, setSource] = useState('x^3-3x')
  const [point, setPoint] = useState('1')
  const [rangeFrom, setRangeFrom] = useState('-3')
  const [rangeTo, setRangeTo] = useState('3')

  const result = useMemo(() => {
    try {
      const fn = compile(source, ['x'])
      const f = (x: number) => fn({ x })
      const x0 = compile(point, [])({})
      const a = compile(rangeFrom, [])({})
      const b = compile(rangeTo, [])({})
      if (![x0, a, b].every(Number.isFinite)) return { error: '坐标或区间无法解析' }
      if (!(b > a)) return { error: '区间上限必须大于下限' }

      // 五点差分，步长取相对尺度，兼顾大小数值量级
      const step = Math.max(1e-6, Math.abs(x0) * 1e-5 || 1e-6)
      const d1 =
        (-f(x0 + 2 * step) + 8 * f(x0 + step) - 8 * f(x0 - step) + f(x0 - 2 * step)) / (12 * step)
      const d2 = (-f(x0 + 2 * step) + 16 * f(x0 + step) - 30 * f(x0) + 16 * f(x0 - step) - f(x0 - 2 * step)) / (12 * step * step)
      const y0 = f(x0)

      // 扫极值点：一阶导变号
      const samples: Array<{ x: number; d1: number; y: number }> = []
      const count = 97
      const dx = (b - a) / (count - 1)
      for (let i = 0; i < count; i++) {
        const x = a + i * dx
        const h = Math.max(1e-6, Math.abs(x) * 1e-5 || 1e-6)
        const slope = (-f(x + 2 * h) + 8 * f(x + h) - 8 * f(x - h) + f(x - 2 * h)) / (12 * h)
        samples.push({ x, d1: slope, y: f(x) })
      }
      const extrema: Array<{ x: number; type: string; y: number }> = []
      for (let i = 1; i < samples.length - 1; i++) {
        const prev = samples[i - 1].d1
        const next = samples[i + 1].d1
        if (!Number.isFinite(prev) || !Number.isFinite(next)) continue
        if (prev > 0 && next < 0) extrema.push({ x: samples[i].x, type: '极大值', y: samples[i].y })
        if (prev < 0 && next > 0) extrema.push({ x: samples[i].x, type: '极小值', y: samples[i].y })
      }
      const increasing = samples.filter(item => item.d1 > 0).length
      return { x0, y0, d1, d2, step, a, b, samples, extrema, increasing, total: samples.length }
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) }
    }
  }, [source, point, rangeFrom, rangeTo])

  const tangent = useMemo(() => {
    if ('error' in result) return ''
    const sign = result.d1 >= 0 ? '+' : '−'
    return `y = ${fmt(result.d1, 6)}·(x − ${fmt(result.x0, 6)}) ${sign} ${fmt(Math.abs(result.y0), 6)}`
  }, [result])

  const report = useMemo(() => {
    if ('error' in result) return result.error
    const slope = result.d1
    const nature = Math.abs(slope) < 1e-7 ? '水平切线（疑似驻点）' : slope > 0 ? '递增' : '递减'
    return [
      `f(${fmt(result.x0)}) = ${fmt(result.y0, 10)}`,
      `一阶导数 f'(x0) ≈ ${fmt(slope, 10)}（${nature}）`,
      `二阶导数 f''(x0) ≈ ${fmt(result.d2, 10)}（${result.d2 > 0 ? '凹向上' : result.d2 < 0 ? '凹向下' : '近似为零'}）`,
      `切线方程：${tangent}`,
      `差分步长 h = ${fmt(result.step, 3)}`,
      `区间 [${fmt(result.a)}, ${fmt(result.b)}] 上采样 ${result.total} 点，其中 ${result.increasing} 点导数为正`,
      result.extrema.length
        ? `疑似极值：${result.extrema.map(item => `x≈${fmt(item.x, 3)} ${item.type} f≈${fmt(item.y, 3)}`).join('；')}`
        : '区间内未发现导数变号，可能是单调区间或极值正好落在采样点之间',
    ].join('\n')
  }, [result, tangent])

  const chart = useMemo(() => {
    if ('error' in result) return null
    const ys = result.samples.map(item => item.y).filter(Number.isFinite)
    const slopes = result.samples.map(item => item.d1).filter(Number.isFinite)
    if (!ys.length || !slopes.length) return null
    const yMin = Math.min(...ys)
    const yMax = Math.max(...ys)
    const sMin = Math.min(...slopes, 0)
    const sMax = Math.max(...slopes, 0)
    const width = 560
    const height = 200
    const ySpan = yMax - yMin || 1
    const sSpan = sMax - sMin || 1
    const toPath = (values: number[], min: number, span: number) =>
      values.map((value, index) => `${(index / (values.length - 1)) * width},${height - ((value - min) / span) * height}`).join(' ')
    return {
      width,
      height,
      curve: toPath(result.samples.map(item => item.y), yMin, ySpan),
      slope: toPath(result.samples.map(item => item.d1), sMin, sSpan),
    }
  }, [result])

  return (
    <ToolLayout
      title="数值求导与切线"
      description="在一点处求一阶与二阶导数，给出切线方程，并扫描区间内的单调性与极值点"
    >
      <Panel title="函数">
        <Field label="f(x)" hint="支持 sin、cos、ln、exp、sqrt、pi、e 等">
          <Input value={source} onChange={setSource} placeholder="x^3-3x" />
        </Field>
        <div className="grid2">
          <Field label="求导点 x0">
            <Input value={point} onChange={setPoint} placeholder="1" />
          </Field>
          <Field label="扫描区间起点">
            <Input value={rangeFrom} onChange={setRangeFrom} placeholder="-3" />
          </Field>
          <Field label="扫描区间终点">
            <Input value={rangeTo} onChange={setRangeTo} placeholder="3" />
          </Field>
        </div>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {SAMPLES.map(([expr, x, from]) => (
            <button
              key={expr}
              type="button"
              className="chip"
              style={{ cursor: 'pointer', border: '1px solid var(--border)' }}
              onClick={() => {
                setSource(expr)
                setPoint(x)
                setRangeFrom(from)
                setRangeTo(String(-Number(from) || 3))
              }}
            >
              {expr} @ x={x}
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
          <Panel title="该点导数" action={<span className="chip">f' ≈ {fmt(result.d1, 4)}</span>}>
            <table className="data-table">
              <tbody>
                <tr>
                  <th>f(x0)</th>
                  <td className="mono">{fmt(result.y0, 8)}</td>
                  <th>f'(x0)</th>
                  <td className="mono">{fmt(result.d1, 8)}</td>
                </tr>
                <tr>
                  <th>f''(x0)</th>
                  <td className="mono">{fmt(result.d2, 8)}</td>
                  <th>差分步长</th>
                  <td className="mono">{fmt(result.step, 3)}</td>
                </tr>
              </tbody>
            </table>
            <Field label="切线方程">
              <ResultBox value={tangent} rows={2} />
            </Field>
          </Panel>

          {chart && (
            <Panel title="函数与导数">
              <svg viewBox={`0 0 ${chart.width} ${chart.height}`} style={{ width: '100%', height: 210 }}>
                <polyline points={chart.curve} fill="none" stroke="var(--accent)" strokeWidth={2} />
                <polyline points={chart.slope} fill="none" stroke="var(--warning)" strokeWidth={1.5} strokeDasharray="5 4" />
              </svg>
              <div className="faint" style={{ fontSize: 12 }}>
                实线为 f(x)，虚线为 f'(x)（各自独立缩放，只看形状与过零点）。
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
          <li>本工具用五点中心差分（O(h⁴)），比简单的前向差分 `(f(x+h)-f(x))/h` 精度高得多。</li>
          <li>步长按 |x| 的相对尺度取，避免 x 很大时 h 太小导致浮点相减抵消。</li>
          <li>二阶导数的形式是「相邻二阶差分」，本质仍在估计 f''，在尖点附近不可靠。</li>
          <li>极值扫描只在一阶导数变号处报告，采样间隔较粗时可能漏掉窄峰。</li>
          <li>需要精确的符号导数请用符号计算；这里适合快速验证数值行为。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
