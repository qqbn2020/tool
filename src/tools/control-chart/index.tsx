import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Chart = 'xr' | 'xb'

// X̄-R 图常数（子组大小 n → A2, D3, D4, d2）
const CONST: Record<number, { a2: number; d3: number; d4: number; d2: number }> = {
  2: { a2: 1.88, d3: 0, d4: 3.267, d2: 1.128 },
  3: { a2: 1.023, d3: 0, d4: 2.574, d2: 1.693 },
  4: { a2: 0.729, d3: 0, d4: 2.282, d2: 2.059 },
  5: { a2: 0.577, d3: 0, d4: 2.114, d2: 2.326 },
  6: { a2: 0.483, d3: 0, d4: 2.004, d2: 2.534 },
  7: { a2: 0.419, d3: 0.076, d4: 1.924, d2: 2.704 },
  8: { a2: 0.373, d3: 0.136, d4: 1.864, d2: 2.847 },
  9: { a2: 0.337, d3: 0.184, d4: 1.816, d2: 2.97 },
  10: { a2: 0.308, d3: 0.223, d4: 1.777, d2: 3.078 },
}

const parseGroups = (text: string) =>
  text
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .map(l => l.split(/[\s,;，、]+/).map(Number).filter(v => Number.isFinite(v)))
    .filter(g => g.length > 0)

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length

export default function ControlChartTool() {
  const [input, setInput] = useState('10.2 10.5 9.8 10.1 10.0\n10.4 10.1 10.3 9.9 10.2\n9.7 10.0 10.6 10.2 10.1\n10.3 10.4 9.9 10.0 10.5')
  const [chart, setChart] = useState<Chart>('xr')
  const toast = useToast()

  const result = useMemo(() => {
    const groups = parseGroups(input)
    if (!groups.length) return { ok: false as const, error: '请每行输入一个子组的多个测量值' }
    const n = groups[0].length
    if (groups.some(g => g.length !== n)) return { ok: false as const, error: '各子组的样本数必须一致' }
    const c = CONST[n]
    if (!c) return { ok: false as const, error: `样本数需在 2–10 之间（当前 ${n}）` }
    const stats = groups.map(g => ({ mean: mean(g), range: Math.max(...g) - Math.min(...g) }))
    const xbarbar = mean(stats.map(s => s.mean))
    const rbar = mean(stats.map(s => s.range))
    const uclX = xbarbar + c.a2 * rbar
    const lclX = xbarbar - c.a2 * rbar
    const uclR = c.d4 * rbar
    const lclR = c.d3 * rbar
    const sigma = rbar / c.d2
    const outX = stats.map((s, i) => (s.mean > uclX || s.mean < lclX ? i + 1 : 0)).filter(Boolean)
    const outR = stats.map((s, i) => (s.range > uclR || s.range < lclR ? i + 1 : 0)).filter(Boolean)
    return {
      ok: true as const, groups, n, c, stats, xbarbar, rbar, uclX, lclX, uclR, lclR, sigma, outX, outR,
    }
  }, [input])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const f = (v: number) => v.toFixed(3)
    const lines: string[] = []
    lines.push(`子组数 ${result.groups.length}，每组样本数 n = ${result.n}`)
    lines.push(`总均值 X̄̄ = ${f(result.xbarbar)}，平均极差 R̄ = ${f(result.rbar)}`)
    lines.push(`过程标准差估计 σ = R̄ / d2 = ${f(result.sigma)}`)
    lines.push('')
    lines.push(chart === 'xr' ? 'X̄ 图（均值图）：' : 'R 图（极差图）：')
    if (chart === 'xr') {
      lines.push(`  UCL = ${f(result.uclX)}`)
      lines.push(`  CL  = ${f(result.xbarbar)}`)
      lines.push(`  LCL = ${f(result.lclX)}`)
      lines.push(`  超出控制限的子组：${result.outX.length ? result.outX.join('、') : '无'}`)
    } else {
      lines.push(`  UCL = ${f(result.uclR)}`)
      lines.push(`  CL  = ${f(result.rbar)}`)
      lines.push(`  LCL = ${f(result.lclR)}`)
      lines.push(`  超出控制限的子组：${result.outR.length ? result.outR.join('、') : '无'}`)
    }
    lines.push('')
    lines.push('常数与逐组数据：')
    lines.push(`  A2=${result.c.a2}  D3=${result.c.d3}  D4=${result.c.d4}  d2=${result.c.d2}`)
    result.stats.forEach((s, i) => {
      const flag = (chart === 'xr' ? result.outX : result.outR).includes(i + 1) ? '  ← 异常' : ''
      lines.push(`  子组 ${i + 1}\t均值 ${f(s.mean)}\t极差 ${f(s.range)}${flag}`)
    })
    lines.push('')
    lines.push('判读：连续 7 点上升/下降、或多数点落在中心线同侧，即使未超限也说明过程有趋势，需要排查。')
    return lines.join('\n')
  }, [result, chart])

  return (
    <ToolLayout title="控制图上下限" description="按子组数据计算 X̄-R 控制图的中心线与上下控制限，标出异常子组。">
      <Panel title="图表类型">
        <Segmented
          value={chart}
          onChange={v => setChart(v as Chart)}
          options={[
            { value: 'xr', label: 'X̄ 均值图' },
            { value: 'xb', label: 'R 极差图' },
          ]}
        />
      </Panel>

      <Panel title="测量数据">
        <Field label="每行一个子组" hint="同组内数值用空格或逗号分隔，各组样本数需一致（2–10 个）">
          <TextBox value={input} onChange={setInput} rows={9} />
        </Field>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <>
          <Panel title="结果">
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              <span className="chip mono">X̄̄ {result.xbarbar.toFixed(3)}</span>
              <span className="chip mono">R̄ {result.rbar.toFixed(3)}</span>
              <span className="chip mono">σ ≈ {result.sigma.toFixed(3)}</span>
              <span className={chart === 'xr' && result.outX.length ? 'chip' : 'chip chip-ok'}>
                X̄ 异常 {result.outX.length || 0} 组
              </span>
              <span className={chart === 'xb' && result.outR.length ? 'chip' : 'chip chip-ok'}>
                R 异常 {result.outR.length || 0} 组
              </span>
            </div>
          </Panel>

          <Panel title="控制限">
            <table className="data-table">
              <thead><tr><th>图</th><th>UCL</th><th>CL</th><th>LCL</th></tr></thead>
              <tbody>
                <tr>
                  <td>X̄ 均值图</td>
                  <td className="mono">{result.uclX.toFixed(3)}</td>
                  <td className="mono">{result.xbarbar.toFixed(3)}</td>
                  <td className="mono">{result.lclX.toFixed(3)}</td>
                </tr>
                <tr>
                  <td>R 极差图</td>
                  <td className="mono">{result.uclR.toFixed(3)}</td>
                  <td className="mono">{result.rbar.toFixed(3)}</td>
                  <td className="mono">{result.lclR.toFixed(3)}</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="逐组数据">
            <table className="data-table">
              <thead><tr><th>子组</th><th>均值</th><th>极差</th><th>状态</th></tr></thead>
              <tbody>
                {result.stats.map((s, i) => {
                  const bad = result.outX.includes(i + 1) || result.outR.includes(i + 1)
                  return (
                    <tr key={i}>
                      <td className="mono">{i + 1}</td>
                      <td className="mono">{s.mean.toFixed(3)}</td>
                      <td className="mono">{s.range.toFixed(3)}</td>
                      <td className="mono">{bad ? '超出控制限' : '正常'}</td>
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
        <ResultBox value={text} rows={18} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>X̄-R 图适用于子组样本数 2–10 的计量型数据，样本更大时通常改用 X̄-S 图。</li>
          <li>控制限由过程本身的数据算出，不是规格公差；不要拿 USL/LSL 当控制限使用。</li>
          <li>常数 A2、D3、D4、d2 按 n 查表内置，n=6 及以下 D3 为 0，极差图没有下控制限。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
