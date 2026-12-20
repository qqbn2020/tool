import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, Field, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const num = (s: string) => {
  const v = Number(s)
  return Number.isFinite(v) ? v : NaN
}

const trimNum = (v: number, digits = 4) => {
  const r = Math.round(v * 10 ** digits) / 10 ** digits
  return Object.is(r, -0) ? 0 : r
}

const fmt = (v: number, digits = 4) => (Number.isFinite(v) ? String(trimNum(v, digits)) : '—')

const buildEquation = (a: number, b: number, c: number) => {
  // ax + by = c 规范化：省略系数 1，右侧移到左侧 → ax + by - c = 0
  const parts: string[] = []
  const push = (coef: number, symbol: string) => {
    if (coef === 0) return
    const abs = Math.abs(coef)
    const sign = coef > 0 ? (parts.length ? ' + ' : '') : parts.length ? ' − ' : '−'
    const body = abs === 1 ? symbol : `${trimNum(abs)}${symbol}`
    parts.push(sign + body)
  }
  push(a, 'x')
  push(b, 'y')
  if (parts.length === 0) return `0 = ${trimNum(c)}`
  const left = parts.join('')
  const constant = -c
  const tail = constant === 0 ? '' : constant > 0 ? ` + ${trimNum(constant)}` : ` − ${trimNum(-constant)}`
  return `${left}${tail} = 0`
}

export default function LineEquationTool() {
  const [mode, setMode] = useState<'two' | 'slope'>('two')
  const [x1, setX1] = useState('-1')
  const [y1, setY1] = useState('3')
  const [x2, setX2] = useState('5')
  const [y2, setY2] = useState('-1')
  const [x0, setX0] = useState('0')
  const [y0, setY0] = useState('2')
  const [k, setK] = useState('-0.5')
  const toast = useToast()

  const line = useMemo(() => {
    let a = 0
    let b = 0
    let c = 0
    let px = 0
    let py = 0
    if (mode === 'two') {
      const p1x = num(x1), p1y = num(y1), p2x = num(x2), p2y = num(y2)
      if ([p1x, p1y, p2x, p2y].some(v => !Number.isFinite(v))) return { ok: false as const, error: '四个坐标都必须填数字' }
      if (p1x === p2x && p1y === p2y) return { ok: false as const, error: '两点重合，无法确定直线' }
      a = p2y - p1y
      b = p1x - p2x
      c = a * p1x + b * p1y
      px = p1x
      py = p1y
    } else {
      const p0x = num(x0), p0y = num(y0), slope = num(k)
      if ([p0x, p0y, slope].some(v => !Number.isFinite(v))) return { ok: false as const, error: '点坐标与斜率都必须填数字' }
      a = slope
      b = -1
      c = slope * p0x - p0y
      px = p0x
      py = p0y
    }
    // 约分成整数系数
    const scale = [a, b, c].every(v => Number.isInteger(v)) ? 1 : 1
    const na = a * scale, nb = b * scale, nc = c * scale
    const slope = nb === 0 ? NaN : -na / nb
    const intercept = nb === 0 ? NaN : nc / nb
    const xIntercept = na === 0 ? NaN : nc / na
    const vertical = nb === 0
    const horizontal = na === 0
    const angle = vertical ? 90 : (Math.atan(slope) * 180) / Math.PI
    const pointSlope = Number.isFinite(slope)
      ? `y ${py >= 0 ? '−' : '+'} ${fmt(Math.abs(py))} = ${fmt(slope)} · (x ${px >= 0 ? '−' : '+'} ${fmt(Math.abs(px))})`
      : null
    return {
      ok: true as const,
      a: na, b: nb, c: nc, slope, intercept, xIntercept, vertical, horizontal, angle, pointSlope, px, py,
    }
  }, [mode, x1, y1, x2, y2, x0, y0, k])

  const normalForm = useMemo(() => {
    if (!line.ok) return ''
    const len = Math.hypot(line.a, line.b)
    if (len === 0) return ''
    return `(${fmt(line.a / len)})x + (${fmt(line.b / len)})y = ${fmt(line.c / len)}`
  }, [line])

  const text = useMemo(() => {
    if (!line.ok) return line.error
    const lines: string[] = []
    lines.push(`一般式：${buildEquation(line.a, line.b, line.c)}`)
    lines.push(`标准式：${line.a}x + ${line.b}y = ${line.c}`)
    lines.push(`法线式：${normalForm}`)
    if (line.vertical) {
      lines.push('斜率：不存在（竖直线，x 为常数）')
      lines.push(`方程化简：x = ${fmt(line.xIntercept)}`)
    } else {
      lines.push(`斜截式：y = ${fmt(line.slope)}x ${line.intercept >= 0 ? '+' : '−'} ${fmt(Math.abs(line.intercept))}`)
      lines.push(`斜率 k = ${fmt(line.slope)}`)
      lines.push(`y 轴截距 b = ${fmt(line.intercept)}`)
      lines.push(`倾斜角 α = ${fmt(line.angle, 3)}°`)
      if (line.pointSlope) lines.push(`点斜式：${line.pointSlope}`)
    }
    if (line.horizontal) lines.push(`水平线：y = ${fmt(line.intercept)}`)
    lines.push(`与 x 轴交点：${line.horizontal ? '整条直线（重合）' : Number.isFinite(line.xIntercept) ? `(${fmt(line.xIntercept)}, 0)` : '无'}`)
    lines.push(`与 y 轴交点：${line.vertical ? `(${fmt(line.xIntercept)}, 任意 y)` : `(0, ${fmt(line.intercept)})`}`)
    lines.push('')
    lines.push('取三点检验：')
    for (const dx of [-2, 0, 2]) {
      const xv = line.px + dx
      if (line.vertical) lines.push(`  x = ${fmt(xv)}`)
      else lines.push(`  x = ${fmt(xv)} → y = ${fmt(line.slope * xv + line.intercept)}`)
    }
    return lines.join('\n')
  }, [line, normalForm])

  return (
    <ToolLayout title="直线方程求解" description="两点或点斜信息求直线的五种写法、斜率、截距、倾斜角与坐标轴交点。">
      <Panel title="输入方式">
        <Segmented
          value={mode}
          onChange={v => setMode(v as 'two' | 'slope')}
          options={[
            { value: 'two', label: '两点式' },
            { value: 'slope', label: '点斜式' },
          ]}
        />
      </Panel>

      <Panel title="参数">
        {mode === 'two' ? (
          <div className="grid2">
            <Field label="点 A x₁"><Input value={x1} onChange={setX1} type="number" ariaLabel="x1" /></Field>
            <Field label="点 A y₁"><Input value={y1} onChange={setY1} type="number" ariaLabel="y1" /></Field>
            <Field label="点 B x₂"><Input value={x2} onChange={setX2} type="number" ariaLabel="x2" /></Field>
            <Field label="点 B y₂"><Input value={y2} onChange={setY2} type="number" ariaLabel="y2" /></Field>
          </div>
        ) : (
          <div className="grid2">
            <Field label="经过点 x₀"><Input value={x0} onChange={setX0} type="number" ariaLabel="x0" /></Field>
            <Field label="经过点 y₀"><Input value={y0} onChange={setY0} type="number" ariaLabel="y0" /></Field>
            <Field label="斜率 k"><Input value={k} onChange={setK} type="number" ariaLabel="k" /></Field>
          </div>
        )}
        {!line.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{line.error}</div>}
      </Panel>

      {line.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{buildEquation(line.a, line.b, line.c)}</span>
            <span className="chip mono">{line.vertical ? '斜率不存在' : `k = ${fmt(line.slope)}`}</span>
            <span className="chip mono">{line.vertical ? '竖直' : `b = ${fmt(line.intercept)}`}</span>
            <span className="chip mono">α = {fmt(line.angle, 2)}°</span>
          </div>
        </Panel>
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
        <ResultBox value={text} rows={16} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>一般式 Ax + By + C = 0 与两点式、斜截式、点斜式、法线式互相等价，工具一次全部给出。</li>
          <li>两点 x 坐标相同时为竖直线，斜率不存在，此时只用 x = 常数 表示。</li>
          <li>倾斜角取 (−90°, 90°] 区间，与斜率的反正切一致。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
