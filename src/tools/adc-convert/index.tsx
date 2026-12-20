import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'value' | 'raw'

export default function AdcConvertTool() {
  const [bits, setBits] = useState('12')
  const [vref, setVref] = useState('3.3')
  const [raw, setRaw] = useState('2048')
  const [volt, setVolt] = useState('1.65')
  const [mode, setMode] = useState<Mode>('value')
  const toast = useToast()

  const result = useMemo(() => {
    const n = Math.round(Number(bits))
    const ref = Number(vref)
    if (!Number.isFinite(n) || n < 1 || n > 32) return { ok: false as const, error: '位数需在 1–32 之间' }
    if (!Number.isFinite(ref) || ref <= 0) return { ok: false as const, error: '参考电压需大于 0' }
    const levels = 2 ** n
    const lsb = ref / levels
    if (mode === 'value') {
      const code = Number(raw)
      if (!Number.isFinite(code) || code < 0 || code >= levels) return { ok: false as const, error: `采样值需在 0–${levels - 1} 之间` }
      return {
        ok: true as const,
        n,
        ref,
        levels,
        lsb,
        code: Math.round(code),
        voltage: (code / levels) * ref,
        ratio: code / levels,
        snr: 6.02 * n + 1.76,
      }
    }
    const v = Number(volt)
    if (!Number.isFinite(v) || v < 0 || v > ref) return { ok: false as const, error: '电压需在 0–Vref 之间' }
    return {
      ok: true as const,
      n,
      ref,
      levels,
      lsb,
      code: Math.round((v / ref) * levels),
      voltage: v,
      ratio: v / ref,
      snr: 6.02 * n + 1.76,
    }
  }, [bits, vref, raw, volt, mode])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`ADC：${result.n} 位，参考电压 ${result.ref} V`)
    lines.push(`量化级数：${result.levels}`)
    lines.push(`最小分辨（1 LSB）：${(result.lsb * 1000).toFixed(4)} mV`)
    lines.push('')
    lines.push(`采样值：${result.code}`)
    lines.push(`对应电压：${result.voltage.toFixed(6)} V（满量程的 ${(result.ratio * 100).toFixed(3)}%）`)
    lines.push(`理论 SNR：${result.snr.toFixed(2)} dB（6.02N + 1.76）`)
    lines.push(`有效位数（ENOB）：约 ${result.n} 位`)
    lines.push('')
    lines.push(`推荐电压换算代码：voltage = raw / ${result.levels} * ${result.ref}`)
    lines.push(`反算：raw = voltage / ${result.ref} * ${result.levels}`)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="ADC 采样值换算"
      description="按位数与参考电压换算采样码与实际电压、1 LSB 分辨率与理论信噪比，支持正反两个方向。"
    >
      <Panel title="ADC 参数">
        <div className="grid2">
          <Field label="分辨率（位）" hint="常见 8/10/12/16/24">
            <Input value={bits} onChange={setBits} type="number" min={1} max={32} step={1} ariaLabel="位数" />
          </Field>
          <Field label="参考电压 Vref（V）">
            <Input value={vref} onChange={setVref} type="number" step={0.01} ariaLabel="参考电压" />
          </Field>
        </div>
      </Panel>

      <Panel title="换算方向">
        <Segmented
          value={mode}
          onChange={value => setMode(value as Mode)}
          options={[
            { value: 'value', label: '采样值 → 电压' },
            { value: 'raw', label: '电压 → 采样值' },
          ]}
        />
        <div className="grid2" style={{ marginTop: 12 }}>
          {mode === 'value' ? (
            <Field label="采样码（十进制）">
              <Input value={raw} onChange={setRaw} type="number" min={0} step={1} ariaLabel="采样值" />
            </Field>
          ) : (
            <Field label="实际电压（V）">
              <Input value={volt} onChange={setVolt} type="number" step={0.001} ariaLabel="实际电压" />
            </Field>
          )}
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.voltage.toFixed(4)} V</span>
            <span className="chip mono">raw {result.code}</span>
            <span className="chip mono">1 LSB {(result.lsb * 1000).toFixed(3)} mV</span>
            <span className="chip mono">SNR {result.snr.toFixed(1)} dB</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>量化级数</td><td className="mono">{result.levels}</td></tr>
              <tr><td>1 LSB</td><td className="mono">{(result.lsb * 1000).toFixed(4)} mV</td></tr>
              <tr><td>满量程电压</td><td className="mono">{result.ref} V</td></tr>
              <tr><td>占满量程</td><td className="mono">{(result.ratio * 100).toFixed(3)}%</td></tr>
              <tr><td>理论 SNR</td><td className="mono">{result.snr.toFixed(2)} dB</td></tr>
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
        <ResultBox value={text} rows={11} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>换算关系：V = raw / 2^N × Vref；部分芯片满量程为 2^N−1，误差仅 1 LSB，可忽略。</li>
          <li>1 LSB 是能分辨的最小电压变化，12 位 3.3 V 系统约 0.806 mV。</li>
          <li>理论 SNR = 6.02N + 1.76 dB，实际受时钟抖动、参考源噪声与 PCB 布局影响会低 1–3 dB。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
