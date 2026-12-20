import { useMemo, useState } from 'react'
import ToolLayout from '../components/ToolLayout'
import Panel from '../components/Panel'
import { Button, Field, Input, Select, TextBox, ResultBox } from '../components/Controls'
import { copyText } from '../lib/clipboard'
import { useToast } from '../components/Toast'

export interface TextField {
  key: string
  label: string
  def: string
  options?: { value: string; label: string }[]
}

export interface TextToolProps {
  description: string
  placeholder?: string
  fields?: TextField[]
  transform: (text: string, v: Record<string, string>) => string
  notes?: string
  rows?: number
}

/** 通用文本工具：输入文本 + 可选参数 → 输出文本 */
export default function TextTool({ description, placeholder, fields = [], transform, notes, rows = 10 }: TextToolProps) {
  const [text, setText] = useState('')
  const [raw, setRaw] = useState<Record<string, string>>(() => {
    const o: Record<string, string> = {}
    for (const f of fields) o[f.key] = f.def
    return o
  })
  const toast = useToast()

  const output = useMemo(() => {
    try {
      return transform(text, raw)
    } catch {
      return '处理失败，请检查输入'
    }
  }, [text, raw, transform])

  return (
    <ToolLayout description={description}>
      <Panel title="输入文本">
        <TextBox value={text} onChange={setText} placeholder={placeholder} rows={8} />
      </Panel>

      {fields.length > 0 && (
        <Panel title="选项">
          <div className="grid2">
            {fields.map((f) => (
              <Field key={f.key} label={f.label}>
                {f.options ? (
                  <Select value={raw[f.key]} onChange={(x) => setRaw((p) => ({ ...p, [f.key]: x }))} options={f.options} />
                ) : (
                  <Input value={raw[f.key]} onChange={(x) => setRaw((p) => ({ ...p, [f.key]: x }))} ariaLabel={f.label} />
                )}
              </Field>
            ))}
          </div>
        </Panel>
      )}

      <Panel
        title="结果"
        action={<Button onClick={() => { void copyText(output); toast('已复制', 'success') }}>复制</Button>}
      >
        <ResultBox value={output} rows={rows} />
        {notes && <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>{notes}</p>}
      </Panel>
    </ToolLayout>
  )
}
