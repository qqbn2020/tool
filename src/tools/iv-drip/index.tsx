import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'rate' | 'time'

const dropFactors = [
  { value: '20', label: '20 滴/mL（大孔径）' },
  { value: '15', label: '15 滴/mL（常规）' },
  { value: '10', label: '10 滴/mL（微量泵管）' },
  { value: '60', label: '60 滴/mL（微量）' },
]

export default function IvDripTool() {
  const [mode, setMode] = useState<Mode>('rate')
  const [volume, setVolume] = useState('500')
  const [hours, setHours] = useState('4')
  const [factor, setFactor] = useState('20')
  const [gtt, setGtt] = useState('40')
  const toast = useToast()

  const result = useMemo(() => {
    const v = Number(volume)
    const f = Number(factor)
    if (!Number.isFinite(v) || v <= 0) return { ok: false as const, error: '液体量需大于 0' }
    if (!Number.isFinite(f) || f <= 0) return { ok: false as const, error: '滴系数需大于 0' }
    if (mode === 'rate') {
      const h = Number(hours)
      if (!Number.isFinite(h) || h <= 0) return { ok: false as const, error: '输注时间需大于 0' }
      const mlPerHour = v / h
      const perMinute = (v * f) / (h * 60)
      return { ok: true as const, mlPerHour, perMinute, totalMinutes: h * 60, v, f }
    }
    const g = Number(gtt)
    if (!Number.isFinite(g) || g <= 0) return { ok: false as const, error: '滴速需大于 0' }
    const mlPerHour = (g * 60) / f
    const minutes = (v / mlPerHour) * 60
    return { ok: true as const, mlPerHour, perMinute: g, totalMinutes: minutes, v, f }
  }, [mode, volume, hours, factor, gtt])

  const fmtDur = (min: number) => {
    const h = Math.floor(min / 60)
    const m = Math.round(min % 60)
    return `${h} 小时 ${m} 分`
  }

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`液体量 ${result.v} mL，滴系数 ${result.f} 滴/mL`)
    lines.push(`设定滴速：${result.perMinute.toFixed(1)} 滴/分（gtt/min）`)
    lines.push(`每小时输注：${result.mlPerHour.toFixed(1)} mL/h`)
    lines.push(`预计总时长：${fmtDur(result.totalMinutes)}（${result.totalMinutes.toFixed(0)} 分钟）`)
    lines.push('')
    lines.push(`15 秒滴数约 ${Math.round(result.perMinute / 4)} 滴，可现场快速核对。`)
    lines.push(`如滴速偏差 10%，总量偏差约 ${(result.v * 0.1).toFixed(1)} mL。`)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="输液速度计算"
      description="按液体量、输注时间与滴系数算每分钟滴速，或按滴速反算输完所需时间。"
    >
      <Panel title="计算方式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as Mode)}
          options={[
            { value: 'rate', label: '算滴速' },
            { value: 'time', label: '算时间' },
          ]}
        />
      </Panel>

      <Panel title="参数">
        <div className="grid2">
          <Field label="液体总量（mL）">
            <Input value={volume} onChange={setVolume} type="number" step={1} ariaLabel="液体量" />
          </Field>
          <Field label="滴系数（滴/mL）">
            <Segmented
              value={factor}
              onChange={setFactor}
              options={dropFactors.map(d => ({ value: d.value, label: d.label.split('（')[0] }))}
            />
          </Field>
          {mode === 'rate' ? (
            <Field label="输注时间（小时）">
              <Input value={hours} onChange={setHours} type="number" step={0.5} ariaLabel="输注时间" />
            </Field>
          ) : (
            <Field label="滴速（滴/分）">
              <Input value={gtt} onChange={setGtt} type="number" step={1} ariaLabel="滴速" />
            </Field>
          )}
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.perMinute.toFixed(1)} 滴/分</span>
            <span className="chip mono">{result.mlPerHour.toFixed(1)} mL/h</span>
            <span className="chip mono">{fmtDur(result.totalMinutes)}</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>每分钟滴数</td><td className="mono">{result.perMinute.toFixed(1)} gtt/min</td></tr>
              <tr><td>每小时流量</td><td className="mono">{result.mlPerHour.toFixed(1)} mL/h</td></tr>
              <tr><td>总时长</td><td className="mono">{fmtDur(result.totalMinutes)}</td></tr>
              <tr><td>15 秒核对滴数</td><td className="mono">{Math.round(result.perMinute / 4)} 滴</td></tr>
            </tbody>
          </table>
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
        <ResultBox value={text} rows={9} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>滴速公式：滴/分 = 液体总量(mL) × 滴系数 ÷ 总分钟数；常规输液器 20 滴/mL。</li>
          <li>本工具仅做算术换算，实际输液速度须遵医嘱，并考虑患者心肾功能与药物性质。</li>
          <li>精密输液、化疗与儿童输液请使用输液泵，不依靠重力滴速估算。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
