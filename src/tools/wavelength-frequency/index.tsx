import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'freq' | 'wave'

const bands = [
  { name: 'ELF 极低频', range: '< 3 kHz' },
  { name: 'VLF 甚低频', range: '3–30 kHz' },
  { name: 'LF 低频', range: '30–300 kHz' },
  { name: 'MF 中频（AM）', range: '0.3–3 MHz' },
  { name: 'HF 高频（短波）', range: '3–30 MHz' },
  { name: 'VHF（FM/对讲）', range: '30–300 MHz' },
  { name: 'UHF（电视/4G）', range: '0.3–3 GHz' },
  { name: 'SHF（WiFi/5G）', range: '3–30 GHz' },
  { name: 'EHF 毫米波', range: '30–300 GHz' },
]

export default function WavelengthTool() {
  const [mode, setMode] = useState<Mode>('freq')
  const [freq, setFreq] = useState('100')
  const [unit, setUnit] = useState<'Hz' | 'kHz' | 'MHz' | 'GHz'>('MHz')
  const [wave, setWave] = useState('3')
  const [waveUnit, setWaveUnit] = useState<'m' | 'cm' | 'mm'>('m')
  const [medium, setMedium] = useState<'vacuum' | 'air' | 'sound'>('vacuum')
  const toast = useToast()

  const result = useMemo(() => {
    const speed = medium === 'sound' ? 343 : 299792458
    const factor = { Hz: 1, kHz: 1e3, MHz: 1e6, GHz: 1e9 }[unit]
    if (mode === 'freq') {
      const f = Number(freq) * factor
      if (!Number.isFinite(f) || f <= 0) return { ok: false as const, error: '频率需大于 0' }
      return { ok: true as const, f, lambda: speed / f, speed, mode }
    }
    const wf = { m: 1, cm: 0.01, mm: 0.001 }[waveUnit]
    const lambda = Number(wave) * wf
    if (!Number.isFinite(lambda) || lambda <= 0) return { ok: false as const, error: '波长需大于 0' }
    return { ok: true as const, f: speed / lambda, lambda, speed, mode }
  }, [mode, freq, unit, wave, waveUnit, medium])

  const fmtFreq = (f: number) => {
    if (f >= 1e9) return `${(f / 1e9).toFixed(3)} GHz`
    if (f >= 1e6) return `${(f / 1e6).toFixed(3)} MHz`
    if (f >= 1e3) return `${(f / 1e3).toFixed(3)} kHz`
    return `${f.toFixed(2)} Hz`
  }

  const fmtWave = (l: number) => {
    if (l >= 1000) return `${(l / 1000).toFixed(3)} km`
    if (l >= 1) return `${l.toFixed(4)} m`
    if (l >= 0.01) return `${(l * 100).toFixed(2)} cm`
    return `${(l * 1000).toFixed(2)} mm`
  }

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`介质：${medium === 'sound' ? '空气声波（343 m/s）' : medium === 'air' ? '空气（≈ 真空光速）' : '真空光速 299792458 m/s'}`)
    lines.push(`频率 f = ${fmtFreq(result.f)}`)
    lines.push(`波长 λ = ${fmtWave(result.lambda)}`)
    lines.push(`周期 T = ${(1 / result.f).toExponential(4)} s`)
    lines.push(`光子能量（仅电磁波有意义）≈ ${(6.62607015e-34 * result.f / 1.602176634e-19).toExponential(4)} eV`)
    lines.push('')
    lines.push(`半波长 = ${fmtWave(result.lambda / 2)}，1/4 波长 = ${fmtWave(result.lambda / 4)}`)
    if (result.f > 0.3e9 && result.f < 300e9) lines.push('该频率属于微波频段，天线尺寸由 1/4 波长决定。')
    return lines.join('\n')
  }, [result, medium])

  return (
    <ToolLayout
      title="波长与频率换算"
      description="电磁波或声波的频率与波长互算（λ = v/f），附周期、光子能量与半波/四分之一波长。"
    >
      <Panel title="换算方向">
        <Segmented
          value={mode}
          onChange={value => setMode(value as Mode)}
          options={[
            { value: 'freq', label: '频率 → 波长' },
            { value: 'wave', label: '波长 → 频率' },
          ]}
        />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="介质">
            <Segmented
              value={medium}
              onChange={value => setMedium(value as 'vacuum' | 'air' | 'sound')}
              options={[
                { value: 'vacuum', label: '真空' },
                { value: 'air', label: '空气' },
                { value: 'sound', label: '声波' },
              ]}
            />
          </Field>
          {mode === 'freq' ? (
            <>
              <Field label="频率">
                <Input value={freq} onChange={setFreq} type="number" step={0.001} ariaLabel="频率" />
              </Field>
              <Field label="单位">
                <Segmented
                  value={unit}
                  onChange={value => setUnit(value as 'Hz' | 'kHz' | 'MHz' | 'GHz')}
                  options={[
                    { value: 'Hz', label: 'Hz' },
                    { value: 'kHz', label: 'kHz' },
                    { value: 'MHz', label: 'MHz' },
                    { value: 'GHz', label: 'GHz' },
                  ]}
                />
              </Field>
            </>
          ) : (
            <>
              <Field label="波长">
                <Input value={wave} onChange={setWave} type="number" step={0.001} ariaLabel="波长" />
              </Field>
              <Field label="单位">
                <Segmented
                  value={waveUnit}
                  onChange={value => setWaveUnit(value as 'm' | 'cm' | 'mm')}
                  options={[
                    { value: 'm', label: '米' },
                    { value: 'cm', label: '厘米' },
                    { value: 'mm', label: '毫米' },
                  ]}
                />
              </Field>
            </>
          )}
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{fmtFreq(result.f)}</span>
            <span className="chip mono">{fmtWave(result.lambda)}</span>
            <span className="chip mono">T { (1 / result.f).toExponential(2) } s</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>频率</td><td className="mono">{fmtFreq(result.f)}</td></tr>
              <tr><td>波长</td><td className="mono">{fmtWave(result.lambda)}</td></tr>
              <tr><td>半波长</td><td className="mono">{fmtWave(result.lambda / 2)}</td></tr>
              <tr><td>1/4 波长</td><td className="mono">{fmtWave(result.lambda / 4)}</td></tr>
              <tr><td>波数</td><td className="mono">{(1 / result.lambda).toFixed(4)} /m</td></tr>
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

      <Panel title="频段对照">
        <table className="data-table">
          <thead>
            <tr><th>频段</th><th>频率范围</th></tr>
          </thead>
          <tbody>
            {bands.map(b => (
              <tr key={b.name}><td>{b.name}</td><td className="mono">{b.range}</td></tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>λ = v / f，电磁波在真空中 v = c = 299792458 m/s；声波在空气中约 343 m/s。</li>
          <li>可见光波长 380–750 nm，对应约 400–790 THz；WiFi 2.4 GHz 波长约 12.5 cm。</li>
          <li>天线振子通常取 1/4 或 1/2 波长，实际长度还要乘缩短系数（0.95 左右）。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
