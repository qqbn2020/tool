import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

export default function JsonFormatTool() {
  const [input, setInput] = useState('')
  const [indent, setIndent] = useState(2)
  const toast = useToast()

  const { output, error, valid } = useMemo(() => {
    if (!input.trim()) return { output: '', error: '', valid: true }
    try {
      const parsed = JSON.parse(input)
      return { output: JSON.stringify(parsed, null, indent), error: '', valid: true }
    } catch (e) {
      return { output: '', error: e instanceof Error ? e.message : String(e), valid: false }
    }
  }, [input, indent])

  return (
    <ToolLayout title="JSON 格式化 / 压缩" description="粘贴 JSON 即时美化，语法错误实时提示">
      <Panel
        title="输入 JSON"
        action={
          <div className="row">
            <Button variant={indent === 2 ? 'primary' : 'ghost'} onClick={() => setIndent(2)}>
              2 空格
            </Button>
            <Button variant={indent === 4 ? 'primary' : 'ghost'} onClick={() => setIndent(4)}>
              4 空格
            </Button>
            <Button variant={indent === 0 ? 'primary' : 'ghost'} onClick={() => setIndent(0)}>
              压缩
            </Button>
          </div>
        }
      >
        <TextBox value={input} onChange={setInput} placeholder='粘贴 JSON，例如 {"name": "toolhub"}…' rows={9} />
        {input.trim() &&
          (valid ? (
            <div className="muted" style={{ marginTop: 8, fontSize: 12, color: 'var(--success)' }}>
              ✓ 语法正确
            </div>
          ) : (
            <div style={{ marginTop: 8, fontSize: 12, color: 'var(--danger)' }}>✗ {error}</div>
          ))}
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            onClick={async () => {
              if (await copyText(output)) toast('已复制', 'success')
              else toast('复制失败', 'error')
            }}
            disabled={!output}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={output} />
      </Panel>
    </ToolLayout>
  )
}
