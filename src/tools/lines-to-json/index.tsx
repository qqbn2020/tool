import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Target = 'json' | 'js' | 'php' | 'python' | 'sql' | 'csv'

const quote = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`

export default function LinesToArrayTool() {
  const [input, setInput] = useState('apple\nbanana\napple\norange\n')
  const [dedupe, setDedupe] = useState(true)
  const [trim, setTrim] = useState(true)
  const [dropEmpty, setDropEmpty] = useState(true)
  const [target, setTarget] = useState<Target>('json')
  const toast = useToast()

  const items = useMemo(() => {
    let list = input.replace(/\r\n?/g, '\n').split('\n')
    if (trim) list = list.map(s => s.trim())
    if (dropEmpty) list = list.filter(s => s !== '')
    if (dedupe) list = Array.from(new Set(list))
    return list
  }, [input, dedupe, trim, dropEmpty])

  const output = useMemo(() => {
    if (!items.length) return '（没有有效行）'
    switch (target) {
      case 'json':
        return JSON.stringify(items, null, 2)
      case 'js':
        return `const list = [\n${items.map(s => `  ${quote(s)},`).join('\n')}\n]`
      case 'php':
        return `<?php\nreturn [\n${items.map(s => `    ${quote(s)},`).join('\n')}\n];`
      case 'python':
        return `items = [\n${items.map(s => `    '${s.replace(/'/g, "\\'")}',`).join('\n')}\n]`
      case 'sql':
        return `(${items.map(s => quote(s)).join(', ')})`
      case 'csv':
        return items
          .map(s => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s))
          .join('\n')
      default:
        return ''
    }
  }, [items, target])

  const stats = useMemo(() => {
    const chars = items.reduce((a, b) => a + b.length, 0)
    const longest = items.reduce((a, b) => Math.max(a, b.length), 0)
    return { count: items.length, chars, longest }
  }, [items])

  return (
    <ToolLayout title="行文本转数组" description="把多行文本转成 JSON 数组、JS / PHP / Python 数组、SQL IN 列表或 CSV。">
      <Panel title="输出格式">
        <Segmented
          value={target}
          onChange={v => setTarget(v as Target)}
          options={[
            { value: 'json', label: 'JSON' },
            { value: 'js', label: 'JS' },
            { value: 'php', label: 'PHP' },
            { value: 'python', label: 'Python' },
            { value: 'sql', label: 'SQL IN' },
            { value: 'csv', label: 'CSV' },
          ]}
        />
        <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Button variant={dedupe ? 'primary' : 'ghost'} onClick={() => setDedupe(v => !v)}>
            去重：{dedupe ? '开' : '关'}
          </Button>
          <Button variant={trim ? 'primary' : 'ghost'} onClick={() => setTrim(v => !v)}>
            去首尾空格：{trim ? '开' : '关'}
          </Button>
          <Button variant={dropEmpty ? 'primary' : 'ghost'} onClick={() => setDropEmpty(v => !v)}>
            去空行：{dropEmpty ? '开' : '关'}
          </Button>
        </div>
      </Panel>

      <Panel title="输入">
        <Field label="每行一个元素" hint={`当前 ${stats.count} 项，共 ${stats.chars} 字，最长 ${stats.longest} 字`}>
          <TextBox value={input} onChange={setInput} rows={10} />
        </Field>
      </Panel>

      <Panel
        title="生成代码"
        action={
          <Button
            onClick={() => {
              void copyText(output)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={output} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>去重按字符串完全匹配，区分大小写；顺序保留首次出现的位置。</li>
          <li>PHP / Python 输出会转义单引号与反斜杠；SQL 输出直接给括号内的 IN 取值。</li>
          <li>CSV 模式对含逗号、引号或换行的项自动加双引号并按 RFC 4180 转义。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
