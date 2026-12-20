import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'ratioToDb' | 'dbToRatio' | 'dbm'

interface Values {
  ok: boolean
  error?: string
  powerDb: number
  voltageDb: number
  power: number
  voltage: number
  mw: number
  watt: number
  dbw: number
}

const fmt = (value: number) => {
  if (!Number.isFinite(value)) return '—'
  if (Math.abs(value) >= 1e6 || (Math.abs(value) < 1e-3 && value !== 0)) return value.toExponential(3)
  return value.toFixed(4)
}

const empty: Values = { ok: false, powerDb: 0, voltageDb: 0, power: 0, voltage: 0, mw: 0, watt: 0, dbw: 0 }

export default function DecibelTool() {
  const [mode, setMode] = useState<Mode>('ratioToDb')
  const [ratio, setRatio] = useState('2')
  const [db, setDb] = useState('3')
  const [kind, setKind] = useState<'power' | 'voltage'>('power')
  const [dbm, setDbm] = useState('0')
  const toast = useToast()

  const result = useMemo<Values>(() => {
    if (mode === 'ratioToDb') {
      const r = Number(ratio)
      if (!Number.isFinite(r) || r <= 0) return { ...empty, error: '倍数需大于 0' }
      return {
        ok: true,
        powerDb: 10 * Math.log10(r),
        voltageDb: 20 * Math.log10(r),
        power: r,
        voltage: r,
        mw: 0,
        watt: 0,
        dbw: 0,
      }
    }
    if (mode === 'dbToRatio') {
      const d = Number(db)
      if (!Number.isFinite(d)) return { ...empty, error: '请输入有效 dB 值' }
      return {
        ok: true,
        powerDb: d,
        voltageDb: d,
        power: 10 ** (d / 10),
        voltage: 10 ** (d / 20),
        mw: 0,
        watt: 0,
        dbw: 0,
      }
    }
    const p = Number(dbm)
    if (!Number.isFinite(p)) return { ...empty, error: '请输入有效 dBm 值' }
    const mw = 10 ** (p / 10)
    return {
      ok: true,
      powerDb: p,
      voltageDb: p,
      power: 0,
      voltage: 0,
      mw,
      watt: mw / 1000,
      dbw: p - 30,
    }
  }, [mode, ratio, db, dbm])

  const text = useMemo(() => {
    if (!result.ok) return result.error ?? ''
    const lines: string[] = []
    if (mode === 'ratioToDb') {
      lines.push(`倍数 ${result.power} 倍`)
      lines.push(`功率口径：${result.powerDb.toFixed(3)} dB（10·log₁₀）`)
      lines.push(`电压/电流口径：${result.voltageDb.toFixed(3)} dB（20·log₁₀）`)
      lines.push('')
      lines.push('记忆点：+3 dB ≈ 功率 2 倍，+6 dB ≈ 电压 2 倍，+10 dB = 功率 10 倍')
      lines.push(`若每 6 dB 距离翻倍，等效 ${(result.powerDb / 6).toFixed(2)} 次`)
    } else if (mode === 'dbToRatio') {
      lines.push(`${result.powerDb} dB`)
      lines.push(`功率倍数：${fmt(result.power)} 倍`)
      lines.push(`电压倍数：${fmt(result.voltage)} 倍`)
      lines.push('')
      lines.push(`以 1 W 为基准时功率为 ${fmt(result.power)} W`)
      if (kind === 'voltage') lines.push('当前口径选择：电压/电流（使用 20·log₁₀）')
    } else {
      lines.push(`${result.powerDb} dBm`)
      lines.push(`功率：${fmt(result.mw)} mW = ${fmt(result.watt)} W`)
      lines.push(`等于 ${result.dbw.toFixed(2)} dBW`)
      lines.push('')
      lines.push('常见值：0 dBm = 1 mW，20 dBm = 100 mW，30 dBm = 1 W')
    }
    return lines.join('\n')
  }, [result, mode, kind])

  return (
    <ToolLayout
      title="分贝与功率换算"
      description="倍数与 dB 互转（功率 10·log、电压 20·log）、dBm 与 mW/W/dBW 换算，射频与音频通用。"
    >
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as Mode)}
          options={[
            { value: 'ratioToDb', label: '倍数 → dB' },
            { value: 'dbToRatio', label: 'dB → 倍数' },
            { value: 'dbm', label: 'dBm ↔ 功率' },
          ]}
        />
      </Panel>

      <Panel title="输入">
        <div className="grid2">
          {mode === 'ratioToDb' && (
            <>
              <Field label="倍数" hint="功率放大 2 倍就填 2">
                <Input value={ratio} onChange={setRatio} type="number" step={0.1} ariaLabel="倍数" />
              </Field>
              <Field label="口径">
                <Segmented
                  value={kind}
                  onChange={value => setKind(value as 'power' | 'voltage')}
                  options={[
                    { value: 'power', label: '功率' },
                    { value: 'voltage', label: '电压' },
                  ]}
                />
              </Field>
            </>
          )}
          {mode === 'dbToRatio' && (
            <Field label="分贝值（dB）">
              <Input value={db} onChange={setDb} type="number" step={0.1} ariaLabel="分贝值" />
            </Field>
          )}
          {mode === 'dbm' && (
            <Field label="功率电平（dBm）">
              <Input value={dbm} onChange={setDbm} type="number" step={0.1} ariaLabel="dBm" />
            </Field>
          )}
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          {mode === 'ratioToDb' && (
            <table className="data-table">
              <tbody>
                <tr><td>功率口径 10·log₁₀</td><td className="mono">{result.powerDb.toFixed(3)} dB</td></tr>
                <tr><td>电压口径 20·log₁₀</td><td className="mono">{result.voltageDb.toFixed(3)} dB</td></tr>
                <tr><td>输入倍数</td><td className="mono">{fmt(result.power)} ×</td></tr>
              </tbody>
            </table>
          )}
          {mode === 'dbToRatio' && (
            <table className="data-table">
              <tbody>
                <tr><td>功率倍数</td><td className="mono">{fmt(result.power)} ×</td></tr>
                <tr><td>电压倍数</td><td className="mono">{fmt(result.voltage)} ×</td></tr>
                <tr><td>以 1 W 为基准</td><td className="mono">{fmt(result.power)} W</td></tr>
              </tbody>
            </table>
          )}
          {mode === 'dbm' && (
            <table className="data-table">
              <tbody>
                <tr><td>毫瓦</td><td className="mono">{fmt(result.mw)} mW</td></tr>
                <tr><td>瓦</td><td className="mono">{fmt(result.watt)} W</td></tr>
                <tr><td>dBW</td><td className="mono">{result.dbw.toFixed(2)} dBW</td></tr>
              </tbody>
            </table>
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
        <ResultBox value={text} rows={9} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>功率用 10·log₁₀，电压/电流用 20·log₁₀；音频里「+6 dB 音量翻倍」指声压，属 20·log 口径。</li>
          <li>dBm 以 1 mW 为基准，0 dBm = 1 mW，30 dBm = 1 W；dBW 以 1 W 为基准，换算差 30。</li>
          <li>dB 是相对量，级联增益直接相加；噪声系数需另用 Friis 公式。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
