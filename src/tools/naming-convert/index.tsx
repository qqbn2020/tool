import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const splitWords = (input: string): string[] => {
  const trimmed = input.trim()
  if (!trimmed) return []
  return trimmed
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_\-.+/\\\s]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .map(w => w.toLowerCase())
}

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1)

export default function NamingConvertTool() {
  const [input, setInput] = useState('user_profile_image\nAPI response code\nhttp-server-port\nmy first tool')
  const toast = useToast()

  const rows = useMemo(() => {
    const lines = input.split('\n').map(l => l.trim()).filter(Boolean)
    return lines.map(line => {
      const words = splitWords(line)
      if (words.length === 0) return null
      return {
        source: line,
        camel: words[0] + words.slice(1).map(cap).join(''),
        pascal: words.map(cap).join(''),
        snake: words.join('_'),
        kebab: words.join('-'),
        constant: words.join('_').toUpperCase(),
        dot: words.join('.'),
        title: words.map(cap).join(' '),
      }
    }).filter((x): x is NonNullable<typeof x> => x !== null)
  }, [input])

  const text = useMemo(() => {
    if (rows.length === 0) return '请输入至少一个标识符'
    const lines: string[] = []
    for (const r of rows) {
      lines.push(`原始：${r.source}`)
      lines.push(`  camelCase   ${r.camel}`)
      lines.push(`  PascalCase  ${r.pascal}`)
      lines.push(`  snake_case  ${r.snake}`)
      lines.push(`  kebab-case  ${r.kebab}`)
      lines.push(`  CONSTANT    ${r.constant}`)
      lines.push(`  dot.case    ${r.dot}`)
      lines.push(`  Title Case  ${r.title}`)
      lines.push('')
    }
    return lines.join('\n').trimEnd()
  }, [rows])

  return (
    <ToolLayout
      title="命名风格转换"
      description="把标识符在 camelCase / PascalCase / snake_case / kebab-case / CONSTANT 之间批量互转。"
    >
      <Panel title="输入（每行一个）">
        <Field label="标识符" hint="下划线、连字符、空格、点号与大小写都会作为分词依据">
          <TextBox value={input} onChange={setInput} rows={6} placeholder="user_profile_image" />
        </Field>
      </Panel>

      <Panel title={`转换结果（${rows.length} 条）`}>
        {rows.length === 0 ? (
          <div className="faint">请输入需要转换的标识符</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr><th>原始</th><th>camelCase</th><th>PascalCase</th><th>snake_case</th><th>kebab-case</th></tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.source}>
                  <td className="faint">{r.source}</td>
                  <td className="mono">{r.camel}</td>
                  <td className="mono">{r.pascal}</td>
                  <td className="mono">{r.snake}</td>
                  <td className="mono">{r.kebab}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel
        title="全部风格文本"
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

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>分词规则：下划线、连字符、空格、斜杠切分，再按小写转大写与连续大写转小写的边界切开，所以 `API response` → `apiResponse`。</li>
          <li>PHP / Laravel 常用 snake_case 表字段 + camelCase 方法；JS / TS 变量用 camelCase，类型与组件用 PascalCase。</li>
          <li>数据库字段与 URL 路径建议统一一套风格，混用会让 ORM 映射与路由命名都变复杂。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
