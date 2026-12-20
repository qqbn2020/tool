import { useMemo, useState } from 'react'
import ToolLayout from '../components/ToolLayout'
import Panel from '../components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../components/Controls'
import { copyText } from '../lib/clipboard'
import { useToast } from '../components/Toast'

export interface CalcField {
  key: string
  label: string
  def: string
  unit?: string
  /** select 选项，提供则渲染下拉 */
  options?: { value: string; label: string }[]
}

export interface CalcResult {
  rows: [string, string][]
  chips?: string[]
  notes?: string
  text?: string
}

export interface CalcToolProps {
  description: string
  fields: CalcField[]
  compute: (v: Record<string, number>, raw: Record<string, string>) => CalcResult
  notes?: string
  rows?: number
}

const num = (s: string) => {
  const v = Number(s)
  return Number.isFinite(v) ? v : 0
}

/** 通用计算器：配置字段 + 计算函数，产出表格/徽章/可复制文本 */
export default function CalcTool({ description, fields, compute, notes, rows = 6 }: CalcToolProps) {
  const [raw, setRaw] = useState<Record<string, string>>(() => {
    const o: Record<string, string> = {}
    for (const f of fields) o[f.key] = f.def
    return o
  })
  const toast = useToast()

  const result = useMemo(() => {
    const v: Record<string, number> = {}
    for (const f of fields) v[f.key] = num(raw[f.key])
    try {
      return compute(v, raw)
    } catch {
      return { rows: [['错误', '输入不合法或超出范围']], notes: '' } as CalcResult
    }
  }, [raw, compute])

  const text = result.text ?? result.rows.map(([k, val]) => `${k}: ${val}`).join('\n')

  return (
    <ToolLayout description={description}>
      <Panel title="输入">
        <div className="grid2">
          {fields.map((f) => (
            <Field key={f.key} label={f.label}>
              {f.options ? (
                <Select value={raw[f.key]} onChange={(x) => setRaw((p) => ({ ...p, [f.key]: x }))} options={f.options} />
              ) : (
                <div className="row" style={{ gap: 8, alignItems: 'center' }}>
                  <Input value={raw[f.key]} onChange={(x) => setRaw((p) => ({ ...p, [f.key]: x }))} type="number" ariaLabel={f.label} />
                  {f.unit && <span className="faint">{f.unit}</span>}
                </div>
              )}
            </Field>
          ))}
        </div>
      </Panel>

      <Panel title="结果">
        {result.chips && result.chips.length > 0 && (
          <div className="row" style={{ gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
            {result.chips.map((c, i) => (
              <span className={i === 0 ? 'chip chip-ok mono' : 'chip mono'} key={i}>{c}</span>
            ))}
          </div>
        )}
        <table className="data-table">
          <tbody>
            {result.rows.map(([k, val], i) => (
              <tr key={i}><td style={{ width: 240 }}>{k}</td><td className="mono">{val}</td></tr>
            ))}
          </tbody>
        </table>
        {(result.notes || notes) && <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>{result.notes || notes}</p>}
      </Panel>

      <Panel
        title="文本结果"
        action={
          <Button onClick={() => { void copyText(text); toast('已复制', 'success') }}>复制</Button>
        }
      >
        <ResultBox value={text} rows={rows} />
      </Panel>
    </ToolLayout>
  )
}
