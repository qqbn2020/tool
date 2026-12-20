import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'

const parseNumbers = (text: string): number[] =>
  text
    .split(/[\s,，;；\t]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map(Number)
    .filter((value) => Number.isFinite(value))

/** 线性插值分位数（与 Excel PERCENTILE.INC / numpy 默认一致） */
const quantileInc = (sorted: number[], p: number): number => {
  if (!sorted.length) return NaN
  if (sorted.length === 1) return sorted[0]
  const index = (sorted.length - 1) * p
  const low = Math.floor(index)
  const high = Math.ceil(index)
  if (low === high) return sorted[low]
  return sorted[low] + (sorted[high] - sorted[low]) * (index - low)
}

export default function PercentileTool() {
  const [raw, setRaw] = useState('12, 18, 21, 25, 25, 27, 30, 33, 41, 55')
  const [probe, setProbe] = useState('27')

  const data = useMemo(() => {
    const values = parseNumbers(raw)
    const sorted = [...values].sort((a, b) => a - b)
    const n = sorted.length
    const sum = sorted.reduce((acc, value) => acc + value, 0)
    const mean = n ? sum / n : 0
    const variance = n > 1 ? sorted.reduce((acc, value) => acc + (value - mean) ** 2, 0) / (n - 1) : 0
    return { values, sorted, n, mean, sd: Math.sqrt(variance) }
  }, [raw])

  const ranks = useMemo(() => {
    if (!data.n) return null
    const target = Number(probe)
    if (!Number.isFinite(target)) return null
    const below = data.sorted.filter((value) => value < target).length
    const equal = data.sorted.filter((value) => value === target).length
    // 两种常见口径：严格小于（PERCENTRANK.EXC 思路）与「小于等于」的中间值
    const pctExcel = data.n > 1 ? below / (data.n - 1) : 0
    const pctMid = data.n ? ((below + equal / 2) / data.n) * 100 : 0
    const pctLE = data.n ? ((below + equal) / data.n) * 100 : 0
    return { target, below, equal, pctExcel: Math.max(0, Math.min(1, pctExcel)) * 100, pctMid, pctLE }
  }, [data, probe])

  const table = [10, 25, 50, 75, 90, 95, 99].map((p) => ({
    p,
    value: quantileInc(data.sorted, p / 100),
  }))

  return (
    <ToolLayout title="百分位与排名" description="压测看 P95、考试看排名、体检看百分位，先搞清楚「含并列」与「插值」两种口径">
      <Panel title="数据">
        <TextBox value={raw} onChange={setRaw} rows={5} placeholder="逗号、空格或换行分隔的一列数字" />
        <div className="row" style={{ gap: 12, marginTop: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="查这个值排第几" inline>
            <Input value={probe} onChange={setProbe} type="number" ariaLabel="查询值" />
          </Field>
        </div>
        <table className="data-table" style={{ marginTop: 12 }}>
          <tbody>
            <tr>
              <td style={{ width: 130 }}>样本数</td>
              <td className="mono">{data.n}</td>
            </tr>
            <tr>
              <td>最小 / 最大</td>
              <td className="mono">{data.n ? `${data.sorted[0]} / ${data.sorted[data.n - 1]}` : '—'}</td>
            </tr>
            <tr>
              <td>均值 / 标准差</td>
              <td className="mono">{data.n ? `${data.mean.toFixed(3)} / ${data.sd.toFixed(3)}` : '—'}</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="该值的排名">
        {!ranks ? (
          <p className="faint" style={{ margin: 0 }}>输入数据与查询值后显示</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 220 }}>口径</th>
                <th style={{ width: 120 }}>百分位</th>
                <th>说明</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>PERCENTRANK（Excel 默认）</td>
                <td className="mono">{ranks.pctExcel.toFixed(2)}%</td>
                <td style={{ fontSize: 12.5 }}>小于该值的个数 ÷ (n−1)，与 Excel PERCENTRANK.INC 一致</td>
              </tr>
              <tr>
                <td>小于等于占比</td>
                <td className="mono">{ranks.pctLE.toFixed(2)}%</td>
                <td style={{ fontSize: 12.5 }}>（小于 + 等于）÷ n，最直观的「超过了多少人」</td>
              </tr>
              <tr>
                <td>并列折半</td>
                <td className="mono">{ranks.pctMid.toFixed(2)}%</td>
                <td style={{ fontSize: 12.5 }}>（小于 + 并列数/2）÷ n，排行榜并列时常用</td>
              </tr>
              <tr>
                <td>比它小的个数</td>
                <td className="mono">{ranks.below} 个（并列 {ranks.equal} 个）</td>
                <td style={{ fontSize: 12.5 }}>第 {ranks.below + 1} 名起（含并列）</td>
              </tr>
            </tbody>
          </table>
        )}
      </Panel>

      <Panel title="分位数（PERCENTILE.INC 线性插值）">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 120 }}>分位</th>
              <th style={{ width: 140 }}>数值</th>
              <th>含义</th>
            </tr>
          </thead>
          <tbody>
            {table.map((row) => (
              <tr key={row.p}>
                <td className="mono">P{row.p}</td>
                <td className="mono">{Number.isFinite(row.value) ? row.value.toFixed(3) : '—'}</td>
                <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  {row.p === 50 ? '中位数，一半数据在它之下' : row.p === 95 ? '压测常用：95% 的请求快于它' : `${row.p}% 的数据不超过这个值`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <ResultBox
          rows={5}
          value={`排序后数据：${data.sorted.join(', ') || '—'}

插值公式：位置 = (n − 1) × p，落在两个数之间按比例取值。
例：n=10、p=0.9 → 位置 8.1 → 取第 9 个与第 10 个数据按 0.1 插值。
Excel 里对应 PERCENTILE.INC；若用 PERCENTILE.EXC（位置 = (n+1)×p）结果会略有差异。`}
        />
      </Panel>
    </ToolLayout>
  )
}
