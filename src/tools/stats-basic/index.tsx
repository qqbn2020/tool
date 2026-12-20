import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './stats-basic.module.css'

function quantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return Number.NaN
  const position = (sorted.length - 1) * p
  const lower = Math.floor(position)
  const upper = Math.ceil(position)
  if (lower === upper) return sorted[lower]
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower)
}

const round = (value: number, digits = 6): string => {
  if (!Number.isFinite(value)) return '—'
  return String(Number(value.toFixed(digits)))
}

const SAMPLE = '12 15 12 18 21 15 30 12 17 19'

export default function StatsBasicTool() {
  const [input, setInput] = useState(SAMPLE)
  const toast = useToast()

  const { rows, error, plain, histogram } = useMemo(() => {
    const tokens = input.split(/[\s,，;；]+/).filter(Boolean)
    if (tokens.length === 0) return { rows: [], error: '', plain: '', histogram: [] }
    const numbers: number[] = []
    for (const token of tokens) {
      const value = Number(token)
      if (!Number.isFinite(value)) return { rows: [], error: `「${token}」不是有效数字`, plain: '', histogram: [] }
      numbers.push(value)
    }
    const count = numbers.length
    const sorted = [...numbers].sort((a, b) => a - b)
    const sum = numbers.reduce((acc, value) => acc + value, 0)
    const mean = sum / count
    const median = quantile(sorted, 0.5)
    const q1 = quantile(sorted, 0.25)
    const q3 = quantile(sorted, 0.75)
    const variancePopulation = numbers.reduce((acc, value) => acc + (value - mean) ** 2, 0) / count
    const varianceSample = count > 1 ? numbers.reduce((acc, value) => acc + (value - mean) ** 2, 0) / (count - 1) : 0
    const stdPopulation = Math.sqrt(variancePopulation)
    const stdSample = Math.sqrt(varianceSample)

    const frequency = new Map<number, number>()
    for (const value of numbers) frequency.set(value, (frequency.get(value) ?? 0) + 1)
    const maxFrequency = Math.max(...frequency.values())
    const modes = [...frequency.entries()].filter(([, times]) => times === maxFrequency).map(([value]) => value)

    const meanAbsDeviation = numbers.reduce((acc, value) => acc + Math.abs(value - mean), 0) / count
    const outliers = numbers.filter((value) => Math.abs(value - mean) > 3 * stdPopulation)
    const skewness =
      stdPopulation === 0
        ? 0
        : numbers.reduce((acc, value) => acc + ((value - mean) / stdPopulation) ** 3, 0) / count

    // 简易直方图（最多 12 组）
    const min = sorted[0]
    const max = sorted[sorted.length - 1]
    const bins = Math.min(12, Math.max(3, Math.round(Math.sqrt(count))))
    const binWidth = (max - min) / bins || 1
    const buckets = Array.from({ length: bins }, () => 0)
    for (const value of numbers) {
      const index = Math.min(bins - 1, Math.max(0, Math.floor((value - min) / binWidth)))
      buckets[index]++
    }
    const peak = Math.max(...buckets, 1)
    const hist = buckets.map((times, index) => ({
      label: `${round(min + index * binWidth, 2)} - ${round(min + (index + 1) * binWidth, 2)}`,
      times,
      width: (times / peak) * 100,
    }))

    const list: [string, string][] = [
      ['样本量 n', String(count)],
      ['总和', round(sum)],
      ['均值', round(mean)],
      ['中位数', round(median)],
      ['众数', `${modes.slice(0, 6).map((value) => round(value)).join(' / ')}（出现 ${maxFrequency} 次）`],
      ['最小值 / 最大值', `${round(min)} / ${round(max)}`],
      ['极差', round(max - min)],
      ['Q1 / Q3', `${round(q1)} / ${round(q3)}`],
      ['四分位距 IQR', round(q3 - q1)],
      ['总体方差 / 标准差', `${round(variancePopulation)} / ${round(stdPopulation)}`],
      ['样本方差 / 标准差', `${round(varianceSample)} / ${round(stdSample)}`],
      ['平均绝对偏差', round(meanAbsDeviation)],
      ['偏度', round(skewness, 4)],
      ['3σ 异常值', outliers.length ? outliers.map((value) => round(value)).join(' / ') : '无'],
    ]

    return {
      rows: list,
      error: '',
      plain: list.map(([label, value]) => `${label}：${value}`).join('\n'),
      histogram: hist,
    }
  }, [input])

  return (
    <ToolLayout title="统计基础计算器" description="粘贴一列数字，立刻得到描述统计全貌与简单分布直方图">
      <Panel
        title="数据"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setInput(SAMPLE)}>
              填入示例
            </Button>
            <Button variant="ghost" onClick={() => setInput('')}>
              清空
            </Button>
          </div>
        }
      >
        <TextBox value={input} onChange={setInput} rows={5} placeholder="空格、逗号或换行分隔，例如 12 15 12 18 21" />
        <div className={styles.tips}>
          <span className="chip">空格 / 逗号 / 分号 / 换行分隔</span>
          <span className="chip">标准差同时给出总体与样本口径</span>
          <span className="chip">四分位用线性插值法</span>
        </div>
      </Panel>

      <Panel
        title="统计结果"
        action={
          <Button
            disabled={!plain}
            onClick={async () => {
              if (await copyText(plain)) toast('已复制结果', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        {error ? (
          <div className={styles.error}>{error}</div>
        ) : rows.length === 0 ? (
          <ResultBox value="" rows={4} placeholder="输入数据后显示结果" />
        ) : (
          <div className={styles.tableWrap}>
            <table className="data-table">
              <tbody>
                {rows.map(([label, value]) => (
                  <tr key={label}>
                    <th scope="row" className={styles.label}>
                      {label}
                    </th>
                    <td className={styles.value}>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {histogram.length > 0 && (
        <Panel title="分布直方图">
          <div className={styles.bars}>
            {histogram.map((bin) => (
              <div key={bin.label} className={styles.barRow}>
                <span className={styles.barLabel}>{bin.label}</span>
                <span className={styles.barTrack}>
                  <span className={styles.barFill} style={{ width: `${bin.width}%` }} />
                </span>
                <span className={styles.barCount}>{bin.times}</span>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </ToolLayout>
  )
}
