import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const parsePoints = (text: string) => {
  const points: Array<{ x: number; y: number }> = []
  for (const line of text.split('\n')) {
    const parts = line.split(/[,，\s]+/).map(item => item.trim()).filter(Boolean)
    if (parts.length < 2) continue
    const x = Number(parts[0])
    const y = Number(parts[1])
    if (Number.isFinite(x) && Number.isFinite(y)) points.push({ x, y })
  }
  return points.sort((a, b) => a.x - b.x)
}

export default function InterpolationTool() {
  const [pointsText, setPointsText] = useState('0, 1\n1, 3\n2, 2\n3, 5\n4, 4')
  const [target, setTarget] = useState('2.5')
  const [method, setMethod] = useState<'linear' | 'lagrange'>('linear')
  const toast = useToast()

  const points = useMemo(() => parsePoints(pointsText), [pointsText])

  const result = useMemo(() => {
    const x = Number(target)
    if (points.length === 0 || !Number.isFinite(x)) return null

    if (method === 'linear') {
      if (points.length === 1) return { value: points[0].y, detail: '只有一个点，取该点值', extrapolated: false }
      const exact = points.find(point => point.x === x)
      if (exact) return { value: exact.y, detail: '命中已知点', extrapolated: false }
      let left = points[0]
      let right = points[points.length - 1]
      for (let i = 0; i < points.length - 1; i++) {
        if (points[i].x <= x && x <= points[i + 1].x) {
          left = points[i]
          right = points[i + 1]
          break
        }
      }
      const outside = x < points[0].x || x > points[points.length - 1].x
      if (right.x === left.x) return { value: left.y, detail: '区间退化，取左端点', extrapolated: outside }
      const t = (x - left.x) / (right.x - left.x)
      const value = left.y + t * (right.y - left.y)
      return {
        value,
        detail: `在 (${left.x}, ${left.y}) 与 (${right.x}, ${right.y}) 之间线性插值，t = ${t.toFixed(4)}`,
        extrapolated: outside,
      }
    }

    // 拉格朗日插值
    let value = 0
    for (let i = 0; i < points.length; i++) {
      let basis = 1
      for (let j = 0; j < points.length; j++) {
        if (i === j) continue
        basis *= (x - points[j].x) / (points[i].x - points[j].x)
      }
      value += points[i].y * basis
    }
    const outside = x < points[0].x || x > points[points.length - 1].x
    return {
      value,
      detail: `用 ${points.length} 个点构造 ${points.length - 1} 次多项式`,
      extrapolated: outside,
    }
  }, [points, target, method])

  const residuals = useMemo(() => {
    if (method !== 'lagrange' || points.length === 0) return []
    return points.map(point => {
      let value = 0
      for (let i = 0; i < points.length; i++) {
        let basis = 1
        for (let j = 0; j < points.length; j++) {
          if (i === j) continue
          basis *= (point.x - points[j].x) / (points[i].x - points[j].x)
        }
        value += points[i].y * basis
      }
      return { x: point.x, y: point.y, fitted: value, diff: value - point.y }
    })
  }, [points, method])

  const text = useMemo(() => {
    const lines: string[] = []
    lines.push(`方法：${method === 'linear' ? '线性插值' : '拉格朗日多项式插值'}`)
    lines.push(`数据点 ${points.length} 个：${points.map(point => `(${point.x}, ${point.y})`).join(' ')}`)
    lines.push('')
    if (!result) {
      lines.push('请检查数据点与目标 x')
      return lines.join('\n')
    }
    lines.push(`x = ${target} 处估计值 ≈ ${result.value.toFixed(6)}`)
    lines.push(result.detail)
    if (result.extrapolated) lines.push('注意：x 超出数据范围，属于外推，误差不可控。')
    if (residuals.length > 0) {
      lines.push('')
      lines.push('回代各数据点（拉格朗日必定全部命中）：')
      for (const row of residuals) {
        lines.push(`x=${row.x} 实际 ${row.y} → 拟合 ${row.fitted.toFixed(6)}，偏差 ${row.diff.toExponential(2)}`)
      }
    }
    return lines.join('\n')
  }, [points, result, residuals, method, target])

  return (
    <ToolLayout
      title="插值计算"
      description="给一组点，估算中间任意 x 的 y 值。线性插值稳、不会震荡；拉格朗日能精确穿过所有点，但点多时容易出现龙格现象。"
    >
      <Panel title="数据点">
        <Field label="每行一点：x, y">
          <TextBox value={pointsText} onChange={setPointsText} rows={7} />
        </Field>
        <div className="grid2">
          <Field label="目标 x">
            <Input value={target} onChange={setTarget} placeholder="2.5" ariaLabel="目标 x" />
          </Field>
          <Field label="方法">
            <Segmented
              value={method}
              onChange={value => setMethod(value as 'linear' | 'lagrange')}
              options={[
                { value: 'linear', label: '线性' },
                { value: 'lagrange', label: '拉格朗日' },
              ]}
            />
          </Field>
        </div>
        {result && (
          <div className="row" style={{ marginTop: 12, gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">f({target}) ≈ {result.value.toFixed(6)}</span>
            {result.extrapolated && <span className="chip" style={{ color: 'var(--warning)' }}>外推</span>}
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
        <ResultBox value={text} rows={14} />
      </Panel>

      {residuals.length > 0 && (
        <Panel title="回代检验">
          <table className="data-table">
            <thead>
              <tr>
                <th>x</th>
                <th>实际 y</th>
                <th>拟合值</th>
                <th>偏差</th>
              </tr>
            </thead>
            <tbody>
              {residuals.map(row => (
                <tr key={row.x}>
                  <td className="mono">{row.x}</td>
                  <td className="mono">{row.y}</td>
                  <td className="mono">{row.fitted.toFixed(6)}</td>
                  <td className="mono">{row.diff.toExponential(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
    </ToolLayout>
  )
}
