import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function BatteryLifeTool() {
  const [capacity, setCapacity] = useState('3000')
  const [load, setLoad] = useState('150')
  const [parallel, setParallel] = useState('1')
  const [efficiency, setEfficiency] = useState('85')
  const [dod, setDod] = useState('90')
  const [mode, setMode] = useState<'ma' | 'w'>('ma')
  const [voltage, setVoltage] = useState('3.7')
  const toast = useToast()

  const result = useMemo(() => {
    const cap = Number(capacity)
    const p = Math.max(1, Number(parallel) || 1)
    const eff = Math.min(100, Math.max(1, Number(efficiency) || 85)) / 100
    const depth = Math.min(100, Math.max(1, Number(dod) || 90)) / 100
    const v = Number(voltage)
    if (!Number.isFinite(cap) || cap <= 0) return { ok: false as const, error: '电池容量需大于 0' }
    let currentMa: number
    if (mode === 'ma') {
      currentMa = Number(load)
      if (!Number.isFinite(currentMa) || currentMa <= 0) return { ok: false as const, error: '负载电流需大于 0' }
    } else {
      const watts = Number(load)
      if (!Number.isFinite(watts) || watts <= 0) return { ok: false as const, error: '负载功率需大于 0' }
      if (!Number.isFinite(v) || v <= 0) return { ok: false as const, error: '请填写电池标称电压' }
      currentMa = (watts / v) * 1000
    }
    const totalMah = cap * p
    const usableWh = (totalMah / 1000) * (Number.isFinite(v) && v > 0 ? v : Number(voltage) || 3.7) * depth
    const hours = (totalMah / currentMa) * eff * depth
    return { ok: true as const, totalMah, currentMa, hours, usableWh, eff, depth, p }
  }, [capacity, load, parallel, efficiency, dod, mode, voltage])

  const fmtDuration = (hours: number) => {
    const d = Math.floor(hours / 24)
    const h = Math.floor(hours % 24)
    const m = Math.round((hours % 1) * 60)
    return d > 0 ? `${d} 天 ${h} 小时 ${m} 分` : `${h} 小时 ${m} 分`
  }

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`总容量：${result.totalMah} mAh（并联 ${result.p} 组）`)
    lines.push(`负载电流：${result.currentMa.toFixed(1)} mA`)
    lines.push(`可用能量：${result.usableWh.toFixed(2)} Wh`)
    lines.push(`预估续航：${fmtDuration(result.hours)}（${result.hours.toFixed(2)} 小时）`)
    lines.push(`效率 ${(result.eff * 100).toFixed(0)}%，放电深度 ${(result.depth * 100).toFixed(0)}% 已计入`)
    lines.push('')
    lines.push(`若每天用 8 小时，可支撑约 ${(result.hours / 8).toFixed(1)} 天`)
    lines.push(`充电次数估算（循环 500 次）：约 ${(500 * result.hours).toFixed(0)} 小时总使用时长`)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="电池续航估算"
      description="按电池容量、负载电流（或功率）、转换效率与放电深度估算可用时长，支持多组并联与 Wh 换算。"
    >
      <Panel title="电池">
        <div className="grid2">
          <Field label="单组容量（mAh）">
            <Input value={capacity} onChange={setCapacity} type="number" min={1} ariaLabel="电池容量" />
          </Field>
          <Field label="并联组数">
            <Input value={parallel} onChange={setParallel} type="number" min={1} step={1} ariaLabel="并联组数" />
          </Field>
          <Field label="标称电压（V）">
            <Input value={voltage} onChange={setVoltage} type="number" step={0.1} ariaLabel="标称电压" />
          </Field>
          <Field label="转换效率（%）" hint="升压/降压板通常 80–92">
            <Input value={efficiency} onChange={setEfficiency} type="number" min={1} max={100} ariaLabel="转换效率" />
          </Field>
          <Field label="放电深度（%）" hint="锂电常用 80–90，铅酸 50">
            <Input value={dod} onChange={setDod} type="number" min={1} max={100} ariaLabel="放电深度" />
          </Field>
        </div>
      </Panel>

      <Panel title="负载">
        <Segmented
          value={mode}
          onChange={value => setMode(value as 'ma' | 'w')}
          options={[
            { value: 'ma', label: '按电流 mA' },
            { value: 'w', label: '按功率 W' },
          ]}
        />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label={mode === 'ma' ? '负载电流（mA）' : '负载功率（W）'}>
            <Input value={load} onChange={setLoad} type="number" min={0.001} step={0.1} ariaLabel="负载" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{fmtDuration(result.hours)}</span>
            <span className="chip mono">{result.totalMah} mAh</span>
            <span className="chip mono">{result.usableWh.toFixed(2)} Wh</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>负载电流</td><td className="mono">{result.currentMa.toFixed(1)} mA</td></tr>
              <tr><td>理论时长（不计损耗）</td><td className="mono">{(result.totalMah / result.currentMa).toFixed(2)} h</td></tr>
              <tr><td>扣除效率与深度</td><td className="mono">{result.hours.toFixed(2)} h</td></tr>
              <tr><td>可用能量</td><td className="mono">{result.usableWh.toFixed(2)} Wh</td></tr>
              <tr><td>每天 8 小时可用</td><td className="mono">{(result.hours / 8).toFixed(1)} 天</td></tr>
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
        <ResultBox value={text} rows={10} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>续航 = 总容量 ÷ 负载电流 × 效率 × 放电深度，未计低温、内阻与老化衰减。</li>
          <li>并联加容量不加电压，串联加电压不加容量；Wh 才是跨电压可比的能量单位。</li>
          <li>锂电池长期满充满放会加速衰减，日常按 80–90% 放电深度估算更贴近实际。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
