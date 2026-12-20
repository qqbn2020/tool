import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'halfEven' | 'halfUp' | 'halfDown' | 'ceil' | 'floor' | 'sig'

const shift = (value: number, digits: number, mode: Mode) => {
  const factor = Math.pow(10, digits)
  const scaled = value * factor
  const sign = scaled < 0 ? -1 : 1
  const abs = Math.abs(scaled)
  const floor = Math.floor(abs)
  const frac = abs - floor
  const isHalf = Math.abs(frac - 0.5) < 1e-9
  let out: number
  if (mode === 'ceil') out = Math.ceil(abs)
  else if (mode === 'floor') out = Math.floor(abs)
  else if (isHalf) {
    if (mode === 'halfUp') out = floor + 1
    else if (mode === 'halfDown') out = floor
    else out = floor % 2 === 0 ? floor : floor + 1
  } else {
    out = Math.round(abs)
  }
  return (sign * out) / factor
}

const sigRound = (value: number, digits: number) => {
  if (value === 0) return 0
  const exp = Math.floor(Math.log10(Math.abs(value)))
  const factor = Math.pow(10, digits - 1 - exp)
  return Math.round(value * factor) / factor
}

export default function RoundingRulesTool() {
  const [value, setValue] = useState('2.345')
  const [digits, setDigits] = useState('2')
  const [mode, setMode] = useState<Mode>('halfEven')
  const toast = useToast()

  const result = useMemo(() => {
    const v = Number(value)
    const d = Math.round(Number(digits))
    if (!Number.isFinite(v)) return { ok: false as const, error: '请输入有效数值' }
    if (!Number.isFinite(d) || d < 0 || d > 10) return { ok: false as const, error: '小数位需在 0–10 之间' }
    if (mode === 'sig') {
      const sig = Math.max(1, Math.min(15, d))
      const out = sigRound(v, sig)
      return { ok: true as const, out, text: out.toPrecision(sig), mode }
    }
    const out = shift(v, d, mode)
    return { ok: true as const, out, text: out.toFixed(d), mode }
  }, [value, digits, mode])

  const compare = useMemo(() => {
    const v = Number(value)
    const d = Math.max(0, Math.min(10, Math.round(Number(digits))))
    if (!Number.isFinite(v)) return []
    const modes: Array<{ key: Mode; label: string }> = [
      { key: 'halfEven', label: '四舍六入五成双（银行家舍入）' },
      { key: 'halfUp', label: '四舍五入（五入）' },
      { key: 'halfDown', label: '五舍（逢五不进）' },
      { key: 'ceil', label: '向上取整' },
      { key: 'floor', label: '向下取整' },
    ]
    return modes.map(m => ({ label: m.label, value: shift(v, d, m.key).toFixed(d) }))
  }, [value, digits])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const head = mode === 'sig'
      ? `数值 ${value} 保留 ${digits} 位有效数字 → ${result.text}`
      : `数值 ${value} 保留 ${digits} 位小数 → ${result.text}`
    const lines = [head, '']
    lines.push('不同修约规则对照：')
    for (const c of compare) lines.push(`  ${c.label}\t${c.value}`)
    return lines.join('\n')
  }, [result, value, digits, mode, compare])

  return (
    <ToolLayout
      title="数值修约规则"
      description="对比四舍五入、四舍六入五成双、五舍与上下取整，并支持按有效数字修约。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="数值">
            <Input value={value} onChange={setValue} type="number" step={0.001} ariaLabel="数值" />
          </Field>
          <Field label={mode === 'sig' ? '有效数字位数' : '保留小数位'}>
            <Input value={digits} onChange={setDigits} type="number" min={0} max={15} step={1} ariaLabel="位数" />
          </Field>
        </div>
        <Field label="修约规则">
          <Segmented
            value={mode}
            onChange={value => setMode(value as Mode)}
            options={[
              { value: 'halfEven', label: '五成双' },
              { value: 'halfUp', label: '四舍五入' },
              { value: 'halfDown', label: '五舍' },
              { value: 'sig', label: '有效数字' },
            ]}
          />
        </Field>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="chip chip-ok mono">{result.text}</span>
            <span className="chip mono">原值 {value}</span>
          </div>
          <table className="data-table">
            <thead><tr><th>规则</th><th>结果</th></tr></thead>
            <tbody>
              {compare.map(c => (
                <tr key={c.label}>
                  <td>{c.label}</td>
                  <td className="mono">{c.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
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
        <ResultBox value={text} rows={10} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>「四舍六入五成双」即银行家舍入：末位为偶数时 5 舍、为奇数时 5 入，可减少多次修约的累积偏差。</li>
          <li>JavaScript 的 Math.round 对 .5 一律向上，只有 toFixed / toPrecision 在部分情形表现为成双。</li>
          <li>统计与检验报告一般要求先算后修约，且修约位数不超过原始数据精度。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
