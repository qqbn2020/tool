import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Lang = 'php' | 'js' | 'ts' | 'python' | 'go' | 'java'

const LABEL: Record<Lang, string> = {
  php: 'PHP 数组',
  js: 'JS 数组',
  ts: 'TS 常量数组',
  python: 'Python 列表',
  go: 'Go 切片',
  java: 'Java String[]',
}

const esc = (s: string, q: string) => s.replace(/\\/g, '\\\\').replace(new RegExp(q, 'g'), `\\${q}`)

export default function StringArrayLiteralTool() {
  const [input, setInput] = useState('apple\nbanana\n"cherry"\nit\'s ok\n中文项')
  const [lang, setLang] = useState<Lang>('php')
  const [name, setName] = useState('items')
  const [indent, setIndent] = useState('4')
  const toast = useToast()

  const items = useMemo(
    () => input.replace(/\r\n?/g, '\n').split('\n').map(s => s.replace(/^\s+|\s+$/g, '')).filter(Boolean),
    [input]
  )

  const width = Math.max(2, Math.min(8, Number(indent) || 4))

  const code = useMemo(() => {
    const pad = ' '.repeat(width)
    if (!items.length) return '（没有有效行）'
    switch (lang) {
      case 'php': {
        const body = items.map(s => `${pad}'${esc(s, "'")}',`).join('\n')
        return `$${name || 'items'} = [\n${body}\n];`
      }
      case 'js': {
        const body = items.map(s => `${pad}'${esc(s, "'")}',`).join('\n')
        return `const ${name || 'items'} = [\n${body}\n]`
      }
      case 'ts': {
        const body = items.map(s => `${pad}'${esc(s, "'")}',`).join('\n')
        return `const ${name || 'items'}: readonly string[] = [\n${body}\n] as const`
      }
      case 'python': {
        const body = items.map(s => `${pad}'${esc(s, "'")}',`).join('\n')
        return `${name || 'items'} = [\n${body}\n]`
      }
      case 'go': {
        const body = items.map(s => `${pad}"${esc(s, '"')}",`).join('\n')
        return `${name || 'items'} := []string{\n${body}\n}`
      }
      case 'java': {
        const body = items.map(s => `${pad}"${esc(s, '"')}",`).join('\n')
        return `String[] ${name || 'items'} = {\n${body}\n};`
      }
      default:
        return ''
    }
  }, [items, lang, name, width])

  return (
    <ToolLayout title="字符串转代码字面量" description="把多行文本直接生成为 PHP / JS / TS / Python / Go / Java 的字符串数组代码。">
      <Panel title="目标语言">
        <Segmented
          value={lang}
          onChange={v => setLang(v as Lang)}
          options={(Object.keys(LABEL) as Lang[]).map(k => ({ value: k, label: LABEL[k] }))}
        />
        <div className="grid2" style={{ marginTop: 10 }}>
          <Field label="变量名">
            <input
              className="mono"
              value={name}
              onChange={e => setName(e.target.value.replace(/[^A-Za-z0-9_$]/g, ''))}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)' }}
              aria-label="变量名"
            />
          </Field>
          <Field label="缩进空格数" hint="2 – 8">
            <input
              type="number"
              min={2}
              max={8}
              value={indent}
              onChange={e => setIndent(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)' }}
              aria-label="缩进空格数"
            />
          </Field>
        </div>
      </Panel>

      <Panel title="数据来源">
        <Field label="每行一个字符串" hint={`共 ${items.length} 项；会自动转义引号与反斜杠`}>
          <TextBox value={input} onChange={setInput} rows={10} />
        </Field>
      </Panel>

      <Panel
        title="生成代码"
        action={
          <Button
            onClick={() => {
              void copyText(code)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={code} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>PHP / JS / TS / Python 用单引号，Go / Java 用双引号，各自转义对应引号与反斜杠。</li>
          <li>每项末尾都会加逗号，方便以后继续追加元素。</li>
          <li>Go 用 := 声明局部切片；如果要在包级声明，把 := 改成 = 并加 var。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
