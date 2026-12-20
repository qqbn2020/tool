import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'
import { fmt } from '../../shared/lib/expr'

/** 线性插值四分位（与 Excel QUARTILE.INC / R 默认一致） */
const quantile = (sorted: number[], p: number): number => {
  if (sorted.length === 0) return Number.NaN
  if (sorted.length === 1) return sorted[0]
  const position = (sorted.length - 1) * p
  const lower = Math.floor(position)
  const upper = Math.ceil(position)
  if (lower === upper) return sorted[lower]
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower)
}

const parseNumbers = (input: string): number[] =>
  input
    .split(/[\s,;，、]+/)
    .map((piece) => piece.trim())
    .filter((piece) => piece.length > 0)
    .map(Number)
    .filter((value) => Number.isFinite(value))

export default function BoxplotTool() {
  const [raw, setRaw] = useState('12, 15, 15, 16, 18, 19, 22, 24, 25, 26, 28, 31, 34, 39, 45')
  const toast = useToast()

  const stats = useMemo(() => {
    const values = parseNumbers(raw)
    if (values.length === 0) return null
    const sorted = [...values].sort((left, right) => left - right)
    const n = sorted.length
    const q1 = quantile(sorted, 0.25)
    const median = quantile(sorted, 0.5)
    const q3 = quantile(sorted, 0.75)
    const iqr = q3 - q1
    const lowFence = q1 - 1.5 * iqr
    const highFence = q3 + 1.5 * iqr
    const extremeLow = q1 - 3 * iqr
    const extremeHigh = q3 + 3 * iqr
    const inner = sorted.filter((value) => value >= lowFence && value <= highFence)
    const outliers = sorted.filter((value) => value < lowFence || value > highFence)
    const mild = outliers.filter((value) => value >= extremeLow && value <= extremeHigh)
    const extreme = outliers.filter((value) => value < extremeLow || value > extremeHigh)
    const sum = sorted.reduce((acc, value) => acc + value, 0)
    const mean = sum / n
    const variance = sorted.reduce((acc, value) => acc + (value - mean) ** 2, 0) / (n > 1 ? n - 1 : 1)
    const sd = Math.sqrt(variance)
    const skew = n > 2 && sd > 0 ? (sorted.reduce((acc, value) => acc + ((value - mean) / sd) ** 3, 0) * n) / ((n - 1) * (n - 2)) : Number.NaN
    return {
      n,
      min: sorted[0],
      max: sorted[n - 1],
      q1,
      median,
      q3,
      iqr,
      lowFence,
      highFence,
      whiskerLow: inner.length ? inner[0] : sorted[0],
      whiskerHigh: inner.length ? inner[inner.length - 1] : sorted[n - 1],
      mild,
      extreme,
      mean,
      sd,
      skew,
    }
  }, [raw])

  const summary = stats
    ? [
        `样本量 n = ${stats.n}`,
        `最小值 ${fmt(stats.min)} / Q1 ${fmt(stats.q1)} / 中位数 ${fmt(stats.median)} / Q3 ${fmt(stats.q3)} / 最大值 ${fmt(stats.max)}`,
        `IQR = ${fmt(stats.iqr)}，上下围栏 ${fmt(stats.lowFence)} ~ ${fmt(stats.highFence)}`,
        `离群点：${stats.mild.length + stats.extreme.length === 0 ? '无' : [...stats.mild, ...stats.extreme].map((value) => fmt(value)).join(', ')}`,
        `均值 ${fmt(stats.mean)}，标准差 ${fmt(stats.sd)}`,
      ].join('\n')
    : ''

  return (
    <ToolLayout title="箱线图与描述统计" description="五数概括、四分位距、离群点一次算清，图形与数字对照看">
      <Panel
        title="数据"
        action={
          <Button variant="ghost" onClick={() => copyText(summary).then((ok) => toast(ok ? '结果已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制结果
          </Button>
        }
      >
        <TextBox
          value={raw}
          onChange={setRaw}
          rows={5}
          placeholder="用逗号、空格或换行分隔，例如 12 15 15 16 18"
        />
        <p className="faint" style={{ marginTop: 10 }}>
          四分位采用线性插值（与 Excel QUARTILE.INC 一致）；围栏为 Q1 − 1.5·IQR 与 Q3 + 1.5·IQR，超出 3·IQR 记为极端离群。
        </p>
      </Panel>

      {!stats ? (
        <Panel title="结果">
          <p className="faint">请粘贴至少一个数字。</p>
        </Panel>
      ) : (
        <>
          <Panel title="箱线图">
            <BoxplotChart
              min={stats.whiskerLow}
              q1={stats.q1}
              median={stats.median}
              q3={stats.q3}
              max={stats.whiskerHigh}
              points={[...stats.mild, ...stats.extreme]}
            />
            <p className="faint" style={{ marginTop: 8 }}>
              须线端点是被围栏圈住的最外侧实际数据点，空心点是离群值。
            </p>
          </Panel>

          <Panel title="描述统计">
            <table className="data-table">
              <tbody>
                {[
                  ['样本量 n', String(stats.n)],
                  ['最小值', fmt(stats.min)],
                  ['下四分位 Q1', fmt(stats.q1)],
                  ['中位数 Q2', fmt(stats.median)],
                  ['上四分位 Q3', fmt(stats.q3)],
                  ['最大值', fmt(stats.max)],
                  ['四分位距 IQR', fmt(stats.iqr)],
                  ['下围栏 Q1 − 1.5IQR', fmt(stats.lowFence)],
                  ['上围栏 Q3 + 1.5IQR', fmt(stats.highFence)],
                  ['须线范围', `${fmt(stats.whiskerLow)} ~ ${fmt(stats.whiskerHigh)}`],
                  ['轻度离群点', stats.mild.length ? stats.mild.map((value) => fmt(value)).join(', ') : '无'],
                  ['极端离群点', stats.extreme.length ? stats.extreme.map((value) => fmt(value)).join(', ') : '无'],
                  ['均值', fmt(stats.mean)],
                  ['样本标准差', fmt(stats.sd)],
                  ['偏度（样本）', Number.isFinite(stats.skew) ? `${fmt(stats.skew)}（${stats.skew > 0.1 ? '右偏' : stats.skew < -0.1 ? '左偏' : '近似对称'}）` : '样本太少'],
                ].map(([label, cell]) => (
                  <tr key={label}>
                    <td style={{ width: 220 }}>{label}</td>
                    <td className="mono">{cell}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}

function BoxplotChart({
  min,
  q1,
  median,
  q3,
  max,
  points,
}: {
  min: number
  q1: number
  median: number
  q3: number
  max: number
  points: number[]
}) {
  const width = 640
  const height = 180
  const padding = 48
  const low = Math.min(min, ...points)
  const high = Math.max(max, ...points)
  const span = high - low || 1
  const toX = (value: number) => padding + ((value - low) / span) * (width - padding * 2)
  const boxTop = 50
  const boxHeight = 70
  const mid = boxTop + boxHeight / 2

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      <line x1={padding - 12} y1={mid} x2={width - padding + 12} y2={mid} stroke="var(--border-strong)" strokeWidth="1" />
      <line x1={toX(min)} y1={mid - 24} x2={toX(min)} y2={mid + 24} stroke="var(--text-muted)" strokeWidth="1.5" />
      <line x1={toX(max)} y1={mid - 24} x2={toX(max)} y2={mid + 24} stroke="var(--text-muted)" strokeWidth="1.5" />
      <line x1={toX(min)} y1={mid} x2={toX(q1)} y2={mid} stroke="var(--text-muted)" strokeWidth="1.5" />
      <line x1={toX(q3)} y1={mid} x2={toX(max)} y2={mid} stroke="var(--text-muted)" strokeWidth="1.5" />
      <rect
        x={toX(q1)}
        y={boxTop}
        width={Math.max(1, toX(q3) - toX(q1))}
        height={boxHeight}
        rx="4"
        fill="color-mix(in srgb, var(--accent) 16%, var(--surface))"
        stroke="var(--accent)"
        strokeWidth="1.5"
      />
      <line x1={toX(median)} y1={boxTop} x2={toX(median)} y2={boxTop + boxHeight} stroke="var(--accent)" strokeWidth="2.5" />
      {points.map((point, index) => (
        <circle key={`${point}-${index}`} cx={toX(point)} cy={mid} r="3.5" fill="var(--surface)" stroke="var(--danger)" strokeWidth="1.5" />
      ))}
      {[
        { value: min, label: `最小值 ${fmt(min)}` },
        { value: q1, label: `Q1 ${fmt(q1)}` },
        { value: median, label: `中位数 ${fmt(median)}` },
        { value: q3, label: `Q3 ${fmt(q3)}` },
        { value: max, label: `最大值 ${fmt(max)}` },
      ].map((item, index) => (
        <text
          key={item.label}
          x={toX(item.value)}
          y={index % 2 === 0 ? height - 22 : height - 6}
          textAnchor="middle"
          fill="var(--text-muted)"
          fontSize="10.5"
          fontFamily="ui-monospace, monospace"
        >
          {item.label}
        </text>
      ))}
    </svg>
  )
}
