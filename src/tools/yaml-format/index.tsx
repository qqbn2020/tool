import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented, TextBox, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

type Out = 'yaml' | 'json'

const SAMPLE = `services:
  web:
    image: nginx:1.27
    ports: ["80:80"]
    environment:
      TZ: Asia/Shanghai
  db:
    image: mysql:8.4
`

export default function YamlFormatTool() {
  const [text, setText] = useState(SAMPLE)
  const [out, setOut] = useState<Out>('yaml')
  const [indent, setIndent] = useState('2')
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const toast = useToast()

  const run = async () => {
    setError(''); setResult('')
    try {
      const yaml: any = await import('js-yaml')
      let data: unknown
      try {
        data = yaml.load(text)
      } catch (err: any) {
        const line = err?.mark?.line !== undefined ? `第 ${err.mark.line + 1} 行：` : ''
        throw new Error(line + (err?.reason || err?.message || 'YAML 语法错误'))
      }
      if (data === undefined || data === null) throw new Error('内容为空，没有可格式化的数据')
      if (out === 'yaml') {
        const n = Math.max(1, Math.min(8, Number(indent) || 2))
        setResult(yaml.dump(data, { indent: n, lineWidth: 120, noRefs: true }))
      } else {
        setResult(JSON.stringify(data, null, 2))
      }
      toast('格式正确', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '处理失败')
    }
  }

  return (
    <ToolLayout description="检查 YAML 是否正确并统一缩进，也可以直接转成 JSON。缩进错位、制表符混用这类问题会明确提示行号">
      <Panel title="YAML 输入">
        <TextBox value={text} onChange={setText} rows={12} placeholder="粘贴 YAML 内容…" />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="输出格式">
            <Segmented
              value={out}
              onChange={(v) => setOut(v)}
              options={[{ value: 'yaml', label: '格式化 YAML' }, { value: 'json', label: '转 JSON' }]}
            />
          </Field>
          {out === 'yaml' && (
            <Field label="缩进空格数">
              <Input type="number" value={indent} onChange={setIndent} min={1} max={8} />
            </Field>
          )}
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void run()}>校验并转换</Button>
          <Button variant="ghost" onClick={() => { setText(''); setResult(''); setError('') }}>清空</Button>
          <Button variant="ghost" disabled={!result} onClick={() => {
            void navigator.clipboard.writeText(result)
            toast('已复制结果', 'success')
          }}>复制结果</Button>
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      {result && (
        <Panel title="结果" action={<span className="chip">{result.split('\n').length} 行</span>}>
          <ResultBox value={result} rows={16} />
        </Panel>
      )}
    </ToolLayout>
  )
}
