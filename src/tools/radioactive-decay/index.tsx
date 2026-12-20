import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'remaining' | 'time'
type Unit = 's' | 'min' | 'h' | 'd' | 'y'

const unitDays: Record<Unit, number> = { s: 1 / 86400, min: 1 / 1440, h: 1 / 24, d: 1, y: 365.25 }

const unitLabel: Record<Unit, string> = { s: '秒', min: '分钟', h: '小时', d: '天', y: '年' }

const fmtNum = (value: number) => {
  if (value === 0) return '0'
  if (Math.abs(value) >= 1e6 || Math.abs(value) < 1e-4) return value.toExponential(3)
  return value.toPrecision(6)
}

export default function RadioactiveDecayTool() {
  const [mode, setMode] = useState<Mode>('remaining')
  const [half, setHalf] = useState('5730')
  const [halfUnit, setHalfUnit] = useState<Unit>('y')
  const [initial, setInitial] = useState('100')
  const [elapsed, setElapsed] = useState('10000')
  const [elapsedUnit, setElapsedUnit] = useState<Unit>('y')
  const [target, setTarget] = useState('12.5')
  const toast = useToast()

  const result = useMemo(() => {
    const t12 = Number(half) * unitDays[halfUnit]
    const n0 = Number(initial)
    if (!Number.isFinite(t12) || t12 <= 0) return { ok: false as const, error: '半衰期需大于 0' }
    if (mode === 'remaining') {
      const t = Number(elapsed) * unitDays[elapsedUnit]
      if (!Number.isFinite(t) || t < 0) return { ok: false as const, error: '经过时间需为非负数' }
      if (!Number.isFinite(n0) || n0 <= 0) return { ok: false as const, error: '初始量需大于 0' }
      const halfLives = t / t12
      const remaining = n0 * 0.5 ** halfLives
      const decayed = n0 - remaining
      return { ok: true as const, mode: 'remaining' as const, t12, halfLives, remaining, decayed, initial: n0, t }
    }
    const t = Number(target)
    if (!Number.isFinite(t) || t <= 0 || t >= 100) return { ok: false as const, error: '目标剩余百分比需在 0–100 之间' }
    const halfLives = Math.log(100 / t) / Math.log(2)
    const total = halfLives * t12
    return { ok: true as const, mode: 'time' as const, t12, halfLives, total, target: t, initial: n0 }
  }, [mode, half, halfUnit, initial, elapsed, elapsedUnit, target])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`半衰期 T½ = ${half} ${unitLabel[halfUnit]}（${result.t12.toFixed(4)} 天）`)
    if (result.mode === 'remaining') {
      lines.push(`经过时间：${elapsed} ${unitLabel[elapsedUnit]}`)
      lines.push(`已过 ${result.halfLives.toFixed(4)} 个半衰期`)
      lines.push(`剩余量：${fmtNum(result.remaining)}（初始 ${result.initial}）`)
      lines.push(`已衰变：${fmtNum(result.decayed)}，占比 ${((result.decayed / result.initial) * 100).toFixed(3)}%`)
      lines.push(`剩余活度占比：${(0.5 ** result.halfLives * 100).toExponential(4)}%`)
    } else {
      lines.push(`目标剩余 ${result.target}%`)
      lines.push(`需要 ${result.halfLives.toFixed(4)} 个半衰期`)
      lines.push(`折合 ${result.total.toFixed(4)} 天 / ${(result.total / 365.25).toFixed(4)} 年`)
    }
    const since = Math.log(2) / result.t12
    lines.push('')
    lines.push(`衰变常数 λ = ${since.toExponential(4)} /天`)
    lines.push(`平均寿命 τ = ${(1 / since).toFixed(4)} 天`)
    return lines.join('\n')
  }, [result, half, halfUnit, elapsed, elapsedUnit])

  return (
    <ToolLayout
      title="放射性衰变计算"
      description="按半衰期算经过时间后的剩余量，或按目标剩余百分比反推所需时间；同时给出衰变常数与平均寿命。"
    >
      <Panel title="核素参数">
        <div className="grid2">
          <Field label="半衰期">
            <Input value={half} onChange={setHalf} type="number" step={0.001} ariaLabel="半衰期" />
          </Field>
          <Field label="单位">
            <Select
              value={halfUnit}
              onChange={value => setHalfUnit(value as Unit)}
              options={[
                { value: 's', label: '秒' },
                { value: 'min', label: '分钟' },
                { value: 'h', label: '小时' },
                { value: 'd', label: '天' },
                { value: 'y', label: '年' },
              ]}
              ariaLabel="半衰期单位"
            />
          </Field>
          <Field label="初始量（Bq / g / %）">
            <Input value={initial} onChange={setInitial} type="number" step={0.01} ariaLabel="初始量" />
          </Field>
        </div>
      </Panel>

      <Panel title="计算方式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as Mode)}
          options={[
            { value: 'remaining', label: '按时间算剩余' },
            { value: 'time', label: '按剩余算时间' },
          ]}
        />
        <div className="grid2" style={{ marginTop: 12 }}>
          {mode === 'remaining' ? (
            <>
              <Field label="经过时间">
                <Input value={elapsed} onChange={setElapsed} type="number" step={1} ariaLabel="经过时间" />
              </Field>
              <Field label="时间单位">
                <Select
                  value={elapsedUnit}
                  onChange={value => setElapsedUnit(value as Unit)}
                  options={[
                    { value: 's', label: '秒' },
                    { value: 'min', label: '分钟' },
                    { value: 'h', label: '小时' },
                    { value: 'd', label: '天' },
                    { value: 'y', label: '年' },
                  ]}
                  ariaLabel="经过时间单位"
                />
              </Field>
            </>
          ) : (
            <Field label="目标剩余百分比（%）">
              <Input value={target} onChange={setTarget} type="number" min={0.0001} max={99.99} step={0.1} ariaLabel="目标剩余百分比" />
            </Field>
          )}
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          {result.mode === 'remaining' ? (
            <>
              <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                <span className="chip chip-ok mono">剩余 {fmtNum(result.remaining)}</span>
                <span className="chip mono">{result.halfLives.toFixed(3)} 个半衰期</span>
                <span className="chip mono">衰变 {((result.decayed / result.initial) * 100).toFixed(2)}%</span>
              </div>
              <table className="data-table" style={{ marginTop: 12 }}>
                <tbody>
                  <tr><td>剩余量</td><td className="mono">{fmtNum(result.remaining)}</td></tr>
                  <tr><td>已衰变量</td><td className="mono">{fmtNum(result.decayed)}</td></tr>
                  <tr><td>经过半衰期</td><td className="mono">{result.halfLives.toFixed(4)}</td></tr>
                </tbody>
              </table>
            </>
          ) : (
            <>
              <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                <span className="chip chip-ok mono">{result.total.toFixed(2)} 天</span>
                <span className="chip mono">{(result.total / 365.25).toFixed(2)} 年</span>
                <span className="chip mono">{result.halfLives.toFixed(2)} T½</span>
              </div>
              <table className="data-table" style={{ marginTop: 12 }}>
                <tbody>
                  <tr><td>所需半衰期数</td><td className="mono">{result.halfLives.toFixed(4)}</td></tr>
                  <tr><td>折合天数</td><td className="mono">{result.total.toFixed(4)}</td></tr>
                  <tr><td>折合年数</td><td className="mono">{(result.total / 365.25).toFixed(4)}</td></tr>
                </tbody>
              </table>
            </>
          )}
        </Panel>
      )}

      <Panel
        title="文本报告"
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
        <ResultBox value={text} rows={11} />
      </Panel>

      <Panel title="常用半衰期">
        <table className="data-table">
          <tbody>
            <tr><td>C-14</td><td className="mono">5730 年</td></tr>
            <tr><td>I-131</td><td className="mono">8.02 天</td></tr>
            <tr><td>Tc-99m</td><td className="mono">6.01 小时</td></tr>
            <tr><td>Ra-226</td><td className="mono">1600 年</td></tr>
            <tr><td>U-238</td><td className="mono">44.7 亿年</td></tr>
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}

