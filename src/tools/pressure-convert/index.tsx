import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const units: Array<{ key: string; label: string; toPa: number }> = [
  { key: 'Pa', label: '帕 Pa', toPa: 1 },
  { key: 'kPa', label: '千帕 kPa', toPa: 1e3 },
  { key: 'MPa', label: '兆帕 MPa', toPa: 1e6 },
  { key: 'bar', label: '巴 bar', toPa: 1e5 },
  { key: 'mbar', label: '毫巴 mbar', toPa: 100 },
  { key: 'psi', label: '磅力/平方英寸 psi', toPa: 6894.757293168 },
  { key: 'atm', label: '标准大气压 atm', toPa: 101325 },
  { key: 'mmHg', label: '毫米汞柱 mmHg', toPa: 133.322387415 },
  { key: 'inHg', label: '英寸汞柱 inHg', toPa: 3386.388640341 },
  { key: 'kgfcm2', label: '千克力/平方厘米 kgf/cm²', toPa: 98066.5 },
  { key: 'mmH2O', label: '毫米水柱 mmH2O', toPa: 9.80665 },
]

export default function PressureConvertTool() {
  const [value, setValue] = useState('1')
  const [unit, setUnit] = useState('bar')
  const toast = useToast()

  const result = useMemo(() => {
    const v = Number(value)
    const u = units.find(x => x.key === unit) ?? units[0]
    if (!Number.isFinite(v)) return { ok: false as const, error: '请输入有效数值' }
    const pa = v * u.toPa
    const rows = units.map(x => ({ label: x.label, value: pa / x.toPa }))
    return { ok: true as const, pa, rows, unitLabel: u.label }
  }, [value, unit])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = [`${value} ${result.unitLabel} = ${result.pa.toExponential(6)} Pa`, '']
    for (const r of result.rows) lines.push(`${r.label}\t${r.value.toPrecision(8)}`)
    return lines.join('\n')
  }, [result, value])

  return (
    <ToolLayout
      title="压力单位换算"
      description="在 Pa、kPa、MPa、bar、psi、atm、mmHg、kgf/cm² 等 11 种压力单位之间换算。"
    >
      <Panel title="输入">
        <div className="grid2">
          <Field label="数值">
            <Input value={value} onChange={setValue} type="number" step={0.001} ariaLabel="数值" />
          </Field>
          <Field label="单位">
            <Select value={unit} onChange={setUnit} options={units.map(u => ({ value: u.key, label: u.label }))} ariaLabel="单位" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="换算结果">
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
        <ResultBox value={text} rows={13} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>标准大气压 1 atm = 101325 Pa = 1.01325 bar = 14.6959 psi = 760 mmHg。</li>
          <li>工程上常把 1 kgf/cm² 近似当作 1 bar，实际差约 2%，精密场合需按 98066.5 Pa 计算。</li>
          <li>汽车胎压标注的「2.5 个压」多指 bar（2.5 bar ≈ 36.3 psi），不是 MPa。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
