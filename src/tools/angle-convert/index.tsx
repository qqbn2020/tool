import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const units: Array<{ key: string; label: string; toDeg: number }> = [
  { key: 'deg', label: '度 °', toDeg: 1 },
  { key: 'rad', label: '弧度 rad', toDeg: 180 / Math.PI },
  { key: 'grad', label: '百分度 grad', toDeg: 0.9 },
  { key: 'turn', label: '圈 turn', toDeg: 360 },
  { key: 'arcmin', label: '角分 ′', toDeg: 1 / 60 },
  { key: 'arcsec', label: '角秒 ″', toDeg: 1 / 3600 },
  { key: 'mrad', label: '毫弧度 mrad', toDeg: (180 / Math.PI) / 1000 },
]

const toDms = (deg: number) => {
  const sign = deg < 0 ? '-' : ''
  const abs = Math.abs(deg)
  const d = Math.floor(abs)
  const mFloat = (abs - d) * 60
  const m = Math.floor(mFloat)
  const s = (mFloat - m) * 60
  return `${sign}${d}° ${m}′ ${s.toFixed(2)}″`
}

export default function AngleConvertTool() {
  const [value, setValue] = useState('45')
  const [unit, setUnit] = useState('deg')
  const [dms, setDms] = useState('30° 15′ 30″')
  const toast = useToast()

  const result = useMemo(() => {
    const v = Number(value)
    const u = units.find(x => x.key === unit) ?? units[0]
    if (!Number.isFinite(v)) return { ok: false as const, error: '请输入有效数值' }
    const deg = v * u.toDeg
    const rows = units.map(x => ({ label: x.label, value: deg / x.toDeg }))
    const rad = deg * Math.PI / 180
    const sin = Math.sin(rad)
    const cos = Math.cos(rad)
    return { ok: true as const, deg, rows, dms: toDms(deg), sin, cos, tan: Math.abs(cos) < 1e-12 ? null : Math.tan(rad) }
  }, [value, unit])

  const parsed = useMemo(() => {
    const negative = dms.trim().startsWith('-')
    const nums = dms.replace(/[^0-9.]+/g, ' ').trim().split(/\s+/).map(Number).filter(n => Number.isFinite(n))
    if (nums.length === 0) return { ok: false as const, text: '无法解析度分秒' }
    const d = nums[0] ?? 0
    const mm = nums[1] ?? 0
    const ss = nums[2] ?? 0
    if (![d, mm, ss].every(Number.isFinite) || mm >= 60 || ss >= 60) return { ok: false as const, text: '分与秒需小于 60' }
    const sign = negative ? -1 : 1
    const deg = sign * (d + mm / 60 + ss / 3600)
    return { ok: true as const, text: `${deg.toFixed(6)}°`, text2: `${(deg * Math.PI / 180).toFixed(8)} rad`, deg }
  }, [dms])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = [`${value} ${unit} = ${result.deg.toFixed(6)}°`, '']
    for (const r of result.rows) lines.push(`${r.label}\t${r.value.toPrecision(8)}`)
    lines.push('')
    lines.push(`度分秒：${result.dms}`)
    lines.push(`sin ${result.sin.toFixed(6)}，cos ${result.cos.toFixed(6)}，tan ${result.tan === null ? '∞' : result.tan.toFixed(6)}`)
    return lines.join('\n')
  }, [result, value, unit])

  return (
    <ToolLayout
      title="角度单位换算"
      description="度、弧度、百分度、圈、角分角秒互转，并给出度分秒写法与三角函数值。"
    >
      <Panel title="输入">
        <div className="grid2">
          <Field label="数值">
            <Input value={value} onChange={setValue} type="number" step={0.01} ariaLabel="数值" />
          </Field>
          <Field label="单位">
            <Select value={unit} onChange={setUnit} options={units.map(u => ({ value: u.key, label: u.label }))} ariaLabel="单位" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="换算结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="chip chip-ok mono">{result.deg.toFixed(4)}°</span>
            <span className="chip mono">{result.dms}</span>
          </div>
          <table className="data-table">
            <thead><tr><th>单位</th><th>数值</th></tr></thead>
            <tbody>
              {result.rows.map(r => (
                <tr key={r.label}>
                  <td>{r.label}</td>
                  <td className="mono">{r.value.toPrecision(8)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel title="度分秒互转">
        <Field label="度分秒" hint="如 30° 15′ 30″ 或 30 15 30">
          <Input value={dms} onChange={setDms} ariaLabel="度分秒" />
        </Field>
        <div className="row" style={{ gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
          {parsed.ok ? (
            <>
              <span className="chip chip-ok mono">{parsed.text}</span>
              <span className="chip mono">{parsed.text2}</span>
            </>
          ) : (
            <span className="chip" style={{ color: 'var(--danger)' }}>{parsed.text}</span>
          )}
        </div>
      </Panel>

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
        <ResultBox value={text} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>1 圈 = 360° = 2π rad ≈ 6.2832 rad；1 rad ≈ 57.2958°；1 百分度 = 0.9°，400 grad 为整圈。</li>
          <li>度分秒是六十进制：45.5125° = 45° 30′ 45″，换算时秒保留两位小数即可。</li>
          <li>工程与天文常把角秒当精度单位：1″ ≈ 4.85×10⁻⁶ rad，测距 1 km 时横向误差约 4.85 mm。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
