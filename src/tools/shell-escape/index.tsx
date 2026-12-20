import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Shell = 'bash' | 'powershell' | 'cmd' | 'json'

const bashQuote = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`
const psQuote = (s: string) => `'${s.replace(/'/g, "''")}'`
const cmdQuote = (s: string) => `"${s.replace(/"/g, '""').replace(/%/g, '%%')}"`
const jsonQuote = (s: string) => JSON.stringify(s)

const LABEL: Record<Shell, string> = {
  bash: 'Bash / sh（单引号）',
  powershell: 'PowerShell（单引号）',
  cmd: 'Windows cmd（双引号）',
  json: 'JSON 字符串',
}

export default function ShellEscapeTool() {
  const [input, setInput] = useState(`echo "hello $USER" && ls -l /tmp/it's mine`)
  const [shell, setShell] = useState<Shell>('bash')
  const toast = useToast()

  const escaped = useMemo(() => {
    switch (shell) {
      case 'bash':
        return bashQuote(input)
      case 'powershell':
        return psQuote(input)
      case 'cmd':
        return cmdQuote(input)
      case 'json':
        return jsonQuote(input)
      default:
        return input
    }
  }, [input, shell])

  const dangerous = useMemo(() => {
    const marks: string[] = []
    if (/[`$]/.test(input)) marks.push('含 $ 或反引号：单引号包裹后不会被 shell 展开')
    if (input.includes('!')) marks.push('含 !：在交互式 Bash 历史扩展中可能被替换，脚本中无影响')
    if (input.includes('\n')) marks.push('含换行：多行字符串在 cmd 中需特殊处理')
    if (input.includes('"') && shell === 'cmd') marks.push('含双引号：cmd 内需写成两个连续双引号')
    if (input.includes("'") && (shell === 'bash' || shell === 'powershell')) marks.push('含单引号：需按该 shell 的规则转义')
    if (/%/.test(input) && shell === 'cmd') marks.push('含 %：cmd 会做变量展开，已转成 %%')
    return marks
  }, [input, shell])

  const text = useMemo(() => {
    const lines: string[] = []
    lines.push(`目标：${LABEL[shell]}`)
    lines.push(`原串长度 ${input.length}，转义后 ${escaped.length}`)
    lines.push('')
    lines.push('转义结果：')
    lines.push(escaped)
    lines.push('')
    if (dangerous.length) {
      lines.push('需要注意：')
      dangerous.forEach(d => lines.push(`  · ${d}`))
    } else {
      lines.push('未检测到需要特别提示的字符。')
    }
    lines.push('')
    lines.push('用法：把上面的结果直接粘到命令里，例如')
    lines.push(shell === 'bash' ? `  printf '%s\\n' ${escaped}` : `  Write-Output ${escaped}`)
    return lines.join('\n')
  }, [input, shell, escaped, dangerous])

  return (
    <ToolLayout title="Shell 命令转义" description="把任意字符串安全转义成 Bash / PowerShell / cmd / JSON 可直接使用的形式。">
      <Panel title="目标环境">
        <Segmented
          value={shell}
          onChange={v => setShell(v as Shell)}
          options={[
            { value: 'bash', label: 'Bash' },
            { value: 'powershell', label: 'PowerShell' },
            { value: 'cmd', label: 'cmd' },
            { value: 'json', label: 'JSON' },
          ]}
        />
        <div className="faint" style={{ marginTop: 8 }}>{LABEL[shell]}</div>
      </Panel>

      <Panel title="原始字符串">
        <TextBox value={input} onChange={setInput} rows={6} />
      </Panel>

      <Panel
        title="转义结果"
        action={
          <Button
            onClick={() => {
              void copyText(escaped)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={escaped} rows={6} />
      </Panel>

      <Panel title="风险提示">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          {dangerous.length ? dangerous.map((d, i) => <li key={i}>{d}</li>) : <li>未检测到需要特别提示的字符。</li>}
        </ul>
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

      <Panel title="规则对照">
        <table className="data-table">
          <thead><tr><th>环境</th><th>引号</th><th>单引号处理</th><th>说明</th></tr></thead>
          <tbody>
            <tr><td>Bash</td><td className="mono">'</td><td className="mono">'\\''</td><td className="faint">单引号内一切原样，$ 不展开</td></tr>
            <tr><td>PowerShell</td><td className="mono">'</td><td className="mono">''</td><td className="faint">单引号是字面量，$ 不展开</td></tr>
            <tr><td>cmd</td><td className="mono">"</td><td className="mono">—</td><td className="faint">% 需写成 %% 避免变量展开</td></tr>
            <tr><td>JSON</td><td className="mono">"</td><td className="mono">\\"</td><td className="faint">直接交给 JSON.stringify</td></tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>Bash 的单引号最安全，唯一例外是要把单引号拆成 '\'' 三段拼接。</li>
          <li>PowerShell 单引号串里 $ 不展开，反引号也不是转义符，比双引号稳妥。</li>
          <li>cmd 没有可靠的通用转义，遇到换行与特殊字符建议改用 PowerShell。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
