import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const parsePoints = (text: string) =>
  text
    .split('\n')
    .map(line => line.split(/[,，\s]+/).map(item => Number(item)).filter(value => Number.isFinite(value)))
    .filter(values => values.length >= 2)
    .map(values => ({ x: values[0], y: values[1] }))

const binomial = (n: number, k: number) => {
  let result = 1
  for (let i = 1; i <= k; i++) result = (result * (n - k + i)) / i
  return result
}

export default function BezierCurveTool() {
  const [pointsText, setPointsText] = useState('0, 200\n80, 40\n220, 360\n300, 120')
  const [t, setT] = useState(50)
  const toast = useToast()

  const points = useMemo(() => parsePoints(pointsText), [pointsText])
  const degree = Math.max(0, points.length - 1)
  const ratio = Math.max(0, Math.min(1, t / 100))

  const result = useMemo(() => {
    if (points.length === 0) return null
    // de Casteljau
    let working = points.map(point => ({ ...point }))
    const layers: Array<Array<{ x: number; y: number }>> = [working.map(point => ({ ...point }))]
    while (working.length > 1) {
      const next: Array<{ x: number; y: number }> = []
      for (let i = 0; i < working.length - 1; i++) {
        next.push({
          x: working[i].x + (working[i + 1].x - working[i].x) * ratio,
          y: working[i].y + (working[i + 1].y - working[i].y) * ratio,
        })
      }
      layers.push(next)
      working = next
    }
    const point = working[0]
    // 一阶导数：n * Σ (P(i+1) - P(i)) * B(t; n-1, i)
    let dx = 0
    let dy = 0
    for (let i = 0; i < degree; i++) {
      const weight = binomial(degree - 1, i) * Math.pow(ratio, i) * Math.pow(1 - ratio, degree - 1 - i)
      dx += (points[i + 1].x - points[i].x) * weight * degree
      dy += (points[i + 1].y - points[i].y) * weight * degree
    }
    return { point, layers, dx, dy }
  }, [points, ratio, degree])

  const path = useMemo(() => {
    if (points.length === 0) return ''
    const [first, ...rest] = points
    const segment = (() => {
      if (degree === 1) return `L ${rest[0].x} ${rest[0].y}`
      if (degree === 2) return `Q ${rest[0].x} ${rest[0].y} ${rest[1].x} ${rest[1].y}`
      if (degree === 3) return `C ${rest[0].x} ${rest[0].y} ${rest[1].x} ${rest[1].y} ${rest[2].x} ${rest[2].y}`
      return ''
    })()
    if (segment) return `M ${first.x} ${first.y} ${segment}`
    // 高阶：采样成折线
    const samples: string[] = []
    for (let i = 0; i <= 120; i++) {
      const u = i / 120
      let working2 = points.map(point => ({ ...point }))
      while (working2.length > 1) {
        const next: Array<{ x: number; y: number }> = []
        for (let j = 0; j < working2.length - 1; j++) {
          next.push({
            x: working2[j].x + (working2[j + 1].x - working2[j].x) * u,
            y: working2[j].y + (working2[j + 1].y - working2[j].y) * u,
          })
        }
        working2 = next
      }
      samples.push(`${working2[0].x.toFixed(2)} ${working2[0].y.toFixed(2)}`)
    }
    return `M ${samples[0]} L ${samples.slice(1).join(' L ')}`
  }, [points, degree])

  const text = useMemo(() => {
    const lines: string[] = []
    lines.push(`阶数：${degree} 次贝塞尔`)
    lines.push(`控制点：${points.map(point => `(${point.x}, ${point.y})`).join(' ')}`)
    lines.push('')
    if (!result) {
      lines.push('请输入至少 2 个控制点，每行 x, y')
      return lines.join('\n')
    }
    lines.push(`t = ${ratio.toFixed(2)}`)
    lines.push(`曲线点：( ${result.point.x.toFixed(3)} , ${result.point.y.toFixed(3)} )`)
    lines.push(`切线方向：( ${result.dx.toFixed(3)} , ${result.dy.toFixed(3)} )`)
    const angle = (Math.atan2(result.dy, result.dx) * 180) / Math.PI
    lines.push(`切线角度：${angle.toFixed(2)}°`)
    lines.push('')
    lines.push(`SVG path：`)
    lines.push(path)
    return lines.join('\n')
  }, [points, result, ratio, degree, path])

  const allX = points.map(point => point.x)
  const allY = points.map(point => point.y)
  const minX = Math.min(...allX, 0)
  const maxX = Math.max(...allX, 1)
  const minY = Math.min(...allY, 0)
  const maxY = Math.max(...allY, 1)
  const pad = 24
  const scale = (value: number, min: number, max: number) => {
    const span = max - min || 1
    return pad + ((value - min) / span) * (360 - pad * 2)
  }

  return (
    <ToolLayout
      title="贝塞尔曲线求值"
      description="给定任意个控制点，用 de Casteljau 算法算任意 t 处的坐标与切线，并生成可直接用的 SVG 路径。二次、三次会输出 Q / C 命令，更高阶采样成折线。"
    >
      <Panel title="控制点">
        <Field label="每行一点：x, y（顺序即控制多边形）">
          <TextBox value={pointsText} onChange={setPointsText} rows={6} />
        </Field>
        <Field label={`t = ${(t / 100).toFixed(2)}`}>
          <Range value={t} onChange={setT} min={0} max={100} step={1} ariaLabel="参数 t" />
        </Field>
      </Panel>

      <Panel title="预览">
        <svg viewBox="0 0 360 360" style={{ width: '100%', maxWidth: 420, background: 'var(--surface-2)', borderRadius: 'var(--radius-md)' }}>
          <polyline
            points={points.map(point => `${scale(point.x, minX, maxX)},${scale(point.y, minY, maxY)}`).join(' ')}
            fill="none"
            stroke="var(--text-muted)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          {points.map((point, index) => (
            <circle key={index} cx={scale(point.x, minX, maxX)} cy={scale(point.y, minY, maxY)} r={4} fill="var(--accent)" />
          ))}
          {result && (
            <circle cx={scale(result.point.x, minX, maxX)} cy={scale(result.point.y, minY, maxY)} r={6} fill="var(--danger)" />
          )}
        </svg>
        <div className="faint" style={{ marginTop: 8 }}>
          虚线为控制多边形（点的顺序），实心点为控制点；曲线点坐标见下方结果。
        </div>
        {result && (
          <div className="row" style={{ marginTop: 10, gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">P(t) = ({result.point.x.toFixed(2)}, {result.point.y.toFixed(2)})</span>
            <span className="chip mono">切线 ( {result.dx.toFixed(2)} , {result.dy.toFixed(2)} )</span>
          </div>
        )}
      </Panel>

      <Panel
        title="结果"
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
        <ResultBox value={text} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>de Casteljau 反复在相邻点之间按 t 取分点，最后一层剩下的点就是曲线上的点，数值稳定、不会溢出。</li>
          <li>三次贝塞尔（4 个点）最常用，SVG 的 `C` 命令、CSS 的 `cubic-bezier()` 都是这一阶。</li>
          <li>t=0 与 t=1 分别落在首尾控制点上，曲线一定经过这两个端点，但不经过中间控制点。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
