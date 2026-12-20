import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface ColorDef { name: string; hex: string; digit: number | null; mult: number | null; tol: number | null }

const colors: ColorDef[] = [
  { name: '黑', hex: '#111827', digit: 0, mult: 1, tol: null },
  { name: '棕', hex: '#78350f', digit: 1, mult: 10, tol: 1 },
  { name: '红', hex: '#dc2626', digit: 2, mult: 100, tol: 2 },
  { name: '橙', hex: '#ea580c', digit: 3, mult: 1000, tol: null },
  { name: '黄', hex: '#eab308', digit: 4, mult: 10000, tol: null },
  { name: '绿', hex: '#16a34a', digit: 5, mult: 100000, tol: 0.5 },
  { name: '蓝', hex: '#2563eb', digit: 6, mult: 1e6, tol: 0.25 },
  { name: '紫', hex: '#7c3aed', digit: 7, mult: 1e7, tol: 0.1 },
  { name: '灰', hex: '#6b7280', digit: 8, mult: 1e8, tol: 0.05 },
  { name: '白', hex: '#e5e7eb', digit: 9, mult: 1e9, tol: null },
  { name: '金', hex: '#d4af37', digit: null, mult: 0.1, tol: 5 },
  { name: '银', hex: '#c0c0c0', digit: null, mult: 0.01, tol: 10 },
]

const digits = colors.filter(c => c.digit !== null).map(c => ({ value: c.name, label: `${c.name}（${c.digit}）` }))
const mults = colors.filter(c => c.mult !== null).map(c => ({ value: c.name, label: `${c.name}（×${c.mult}）` }))
const tols = colors.filter(c => c.tol !== null).map(c => ({ value: c.name, label: `${c.name}（±${c.tol}%）` }))

const fmtOhm = (value: number) => {
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)} MΩ`
  if (value >= 1e3) return `${(value / 1e3).toFixed(2)} kΩ`
  return `${value.toFixed(2)} Ω`
}

const findColor = (name: string) => colors.find(c => c.name === name) ?? colors[0]

export default function ResistorColorTool() {
  const [mode, setMode] = useState<'read' | 'build'>('read')
  const [bands, setBands] = useState<'4' | '5'>('4')
  const [b1, setB1] = useState('棕')
  const [b2, setB2] = useState('黑')
  const [b3, setB3] = useState('红')
  const [b4, setB4] = useState('红')
  const [tol, setTol] = useState('金')
  const [ohms, setOhms] = useState('1000')
  const [tolValue, setTolValue] = useState('1')
  const toast = useToast()

  const result = useMemo(() => {
    if (mode === 'read') {
      const c1 = findColor(b1)
      const c2 = findColor(b2)
      const five = bands === '5'
      const c3 = findColor(b3)
      const cMult = findColor(five ? b4 : b3)
      const cTol = findColor(tol)
      if (c1.digit === null || c2.digit === null) return { ok: false as const, error: '前两环必须是数字色' }
      if (five && c3.digit === null) return { ok: false as const, error: '五色环第三环必须是数字色' }
      if (cMult.mult === null) return { ok: false as const, error: '倍率环不能是数字以外的颜色' }
      const c3digit = c3.digit ?? 0
      const base = five ? c1.digit * 100 + c2.digit * 10 + c3digit : c1.digit * 10 + c2.digit
      const value = base * cMult.mult
      const tolerance = cTol.tol ?? 20
      return { ok: true as const, value, tolerance, base, mult: cMult.mult, list: five ? [c1, c2, c3, cMult, cTol] : [c1, c2, cMult, cTol] }
    }
    const value = Number(ohms)
    const tolerance = Number(tolValue)
    if (!Number.isFinite(value) || value <= 0) return { ok: false as const, error: '阻值需大于 0' }
    const exp = Math.floor(Math.log10(value))
    const base = Math.round(value / 10 ** exp)
    const five = base >= 100 || String(base).length > 2
    const expUsed = five ? exp - 2 : exp - 1
    if (expUsed < -2 || expUsed > 9) return { ok: false as const, error: '阻值超出常见色环范围（0.01 Ω – 99 GΩ）' }
    const digitColors = colors.filter(c => c.digit !== null)
    const multColor = colors.find(c => c.mult !== null && Math.abs(c.mult - 10 ** expUsed) < 1e-9)
    if (!multColor) return { ok: false as const, error: '该阻值无法用标准倍率表示' }
    const tolColor = colors.find(c => c.tol !== null && Math.abs(c.tol - tolerance) < 1e-9) ?? colors[11]
    const d1 = digitColors[Math.floor(base / (five ? 100 : 10)) % 10]
    const d2 = digitColors[Math.floor(base / (five ? 10 : 1)) % 10]
    const d3 = five ? digitColors[base % 10] : null
    return { ok: true as const, value, tolerance, base, mult: multColor.mult, list: five ? [d1, d2, d3 as ColorDef, multColor, tolColor] : [d1, d2, multColor, tolColor] }
  }, [mode, bands, b1, b2, b3, b4, tol, ohms, tolValue])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`阻值：${fmtOhm(result.value)}（${result.value} Ω）`)
    lines.push(`精度：±${result.tolerance}%`)
    lines.push(`范围：${fmtOhm(result.value * (1 - result.tolerance / 100))} ~ ${fmtOhm(result.value * (1 + result.tolerance / 100))}`)
    lines.push(`色环：${result.list.map(c => c.name).join(' ')}（${result.list.length} 环）`)
    lines.push(`基数 ${result.base} × ${result.mult}`)
    lines.push('')
    lines.push('常见 E12 邻近值：' + [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2].map(k => fmtOhm(k * 10 ** Math.floor(Math.log10(result.value)))).join('、'))
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="电阻色环解读"
      description="四色环 / 五色环正查阻值与精度，也能按阻值反查该涂哪几环，附 ±精度范围与 E12 邻近值。"
    >
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as 'read' | 'build')}
          options={[
            { value: 'read', label: '色环 → 阻值' },
            { value: 'build', label: '阻值 → 色环' },
          ]}
        />
      </Panel>

      {mode === 'read' ? (
        <Panel title="色环">
          <div style={{ marginBottom: 12 }}>
            <Segmented
              value={bands}
              onChange={value => setBands(value as '4' | '5')}
              options={[
                { value: '4', label: '四色环' },
                { value: '5', label: '五色环' },
              ]}
            />
          </div>
          <div className="grid2">
            <Field label="第 1 环（十位/百位）">
              <Select value={b1} onChange={setB1} options={digits} ariaLabel="第一环" />
            </Field>
            <Field label="第 2 环（个位/十位）">
              <Select value={b2} onChange={setB2} options={digits} ariaLabel="第二环" />
            </Field>
            {bands === '5' && (
              <Field label="第 3 环（个位）">
                <Select value={b3} onChange={setB3} options={digits} ariaLabel="第三环" />
              </Field>
            )}
            <Field label="倍率环">
              <Select value={bands === '5' ? b4 : b3} onChange={bands === '5' ? setB4 : setB3} options={mults} ariaLabel="倍率环" />
            </Field>
            <Field label="精度环">
              <Select value={tol} onChange={setTol} options={tols} ariaLabel="精度环" />
            </Field>
          </div>
        </Panel>
      ) : (
        <Panel title="阻值">
          <div className="grid2">
            <Field label="阻值（Ω）">
              <Input value={ohms} onChange={setOhms} type="number" min={0.01} ariaLabel="阻值" />
            </Field>
            <Field label="精度（%）">
              <Select
                value={tolValue}
                onChange={setTolValue}
                options={['1', '2', '5', '10'].map(v => ({ value: v, label: `±${v}%` }))}
                ariaLabel="精度"
              />
            </Field>
          </div>
        </Panel>
      )}

      {!result.ok && <div style={{ color: 'var(--danger)' }}>{result.error}</div>}

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            {result.list.map((c, i) => (
              <span key={`${c.name}-${i}`} className="chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 12, height: 12, borderRadius: 3, background: c.hex, border: '1px solid var(--border-strong)' }} />
                {c.name}
              </span>
            ))}
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>阻值</td><td className="mono">{fmtOhm(result.value)}</td></tr>
              <tr><td>精度</td><td className="mono">±{result.tolerance}%</td></tr>
              <tr><td>下限</td><td className="mono">{fmtOhm(result.value * (1 - result.tolerance / 100))}</td></tr>
              <tr><td>上限</td><td className="mono">{fmtOhm(result.value * (1 + result.tolerance / 100))}</td></tr>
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
        <ResultBox value={text} rows={8} />
      </Panel>

      <Panel title="色环对照">
        <table className="data-table">
          <thead>
            <tr><th>颜色</th><th>数字</th><th>倍率</th><th>精度</th></tr>
          </thead>
          <tbody>
            {colors.map(c => (
              <tr key={c.name}>
                <td><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: 3, background: c.hex, marginRight: 6, border: '1px solid var(--border-strong)', verticalAlign: 'middle' }} />{c.name}</td>
                <td className="mono">{c.digit ?? '—'}</td>
                <td className="mono">{c.mult ?? '—'}</td>
                <td className="mono">{c.tol === null ? '—' : `±${c.tol}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}

