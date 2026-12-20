import { useMemo, useState } from 'react'
import ToolLayout from '../components/ToolLayout'
import Panel from '../components/Panel'
import { Button, Field, Range, Select, Input } from '../components/Controls'
import { useToast } from '../components/Toast'

export interface GenControl {
  key: string
  label: string
  type: 'range' | 'number' | 'select' | 'text' | 'color'
  def: string
  min?: number
  max?: number
  step?: number
  options?: { value: string; label: string }[]
}

export interface SvgGenToolProps {
  description: string
  controls?: GenControl[]
  build: (v: Record<string, string>) => string
  notes?: string
  rows?: number
}

/** 通用 SVG 生成：参数 → SVG 字符串 → 代码 + 预览 + 下载 */
export default function SvgGenTool({ description, controls = [], build, notes, rows = 10 }: SvgGenToolProps) {
  const [raw, setRaw] = useState<Record<string, string>>(() => {
    const o: Record<string, string> = {}
    for (const c of controls) o[c.key] = c.def
    return o
  })
  const toast = useToast()

  const svg = useMemo(() => {
    try { return build(raw) } catch { return '' }
  }, [raw, build])

  const download = () => {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'graphic.svg'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast('已下载 SVG', 'success')
  }

  return (
    <ToolLayout description={description}>
      {controls.length > 0 && (
        <Panel title="参数">
          <div className="grid2">
            {controls.map((c) => (
              <Field key={c.key} label={c.label}>
                {c.type === 'range' ? (
                  <div className="row" style={{ gap: 10, alignItems: 'center' }}>
                    <Range value={Number(raw[c.key])} min={c.min ?? 0} max={c.max ?? 100} step={c.step ?? 1}
                      onChange={(x) => setRaw((p) => ({ ...p, [c.key]: String(x) }))} ariaLabel={c.label} />
                    <span className="mono faint" style={{ minWidth: 44 }}>{raw[c.key]}</span>
                  </div>
                ) : c.type === 'color' ? (
                  <input type="color" value={raw[c.key]} onChange={(e) => setRaw((p) => ({ ...p, [c.key]: e.target.value }))} />
                ) : c.type === 'select' ? (
                  <Select value={raw[c.key]} options={c.options || []}
                    onChange={(x) => setRaw((p) => ({ ...p, [c.key]: x }))} ariaLabel={c.label} />
                ) : c.type === 'number' ? (
                  <Input type="number" value={raw[c.key]} min={c.min} max={c.max} step={c.step}
                    onChange={(x) => setRaw((p) => ({ ...p, [c.key]: x }))} ariaLabel={c.label} />
                ) : (
                  <Input value={raw[c.key]} onChange={(x) => setRaw((p) => ({ ...p, [c.key]: x }))} ariaLabel={c.label} />
                )}
              </Field>
            ))}
          </div>
        </Panel>
      )}

      <Panel title="预览" action={<Button onClick={download} disabled={!svg}>下载 SVG</Button>}>
        <div style={{ textAlign: 'center', minHeight: 160, padding: 16, background: '#f8fafc', borderRadius: 8 }}
          dangerouslySetInnerHTML={{ __html: svg }} />
        {notes && <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>{notes}</p>}
      </Panel>

      <Panel title="SVG 代码">
        <textarea value={svg} readOnly rows={rows} spellCheck={false}
          style={{ width: '100%', fontFamily: 'monospace', fontSize: 12, padding: 10, minHeight: 160 }} />
      </Panel>
    </ToolLayout>
  )
}
