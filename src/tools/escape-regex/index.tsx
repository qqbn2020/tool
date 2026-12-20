import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SPECIAL = /[.*+?^${}()|[\]\\/]/g

const escapeLiteral = (s: string) => s.replace(SPECIAL, '\\$&')
const escapeClass = (s: string) => s.replace(/[\\\]^[-]/g, '\\$&')

export default function EscapeRegexTool() {
  const [input, setInput] = useState('价格是 19.99 元（含税），路径 C:\\temp\\a.txt')
  const [mode, setMode] = useState<'literal' | 'ctor' | 'class'>('literal')
  const [flags, setFlags] = useState('g')
  const toast = useToast()

  const result = useMemo(() => {
    const source = input
    const literal = escapeLiteral(source)
    const ctor = `new RegExp(${JSON.stringify(source)}, '${flags}')`
    const classBody = escapeClass(source)
    let check = ''
    try {
      const re = new RegExp(literal, flags)
      check = re.test(source) ? '校验通过：转义后的正则能匹配原始字符串' : '校验失败：似乎还有未转义字符'
    } catch (e) {
      check = `校验异常：${e instanceof Error ? e.message : String(e)}`
    }
    const specials = (source.match(SPECIAL) ?? []).length
    return { literal, ctor, classBody, check, specials, len: source.length }
  }, [input, flags])

  const output = useMemo(() => {
    switch (mode) {
      case 'literal':
        return `/${result.literal}/${flags}`
      case 'ctor':
        return result.ctor
      case 'class':
        return `[${result.classBody}]`
      default:
        return ''
    }
  }, [mode, result])

  return (
    <ToolLayout title="正则转义工具" description="把普通字符串转义成可安全放进 RegExp 的写法，并当场校验能否匹配原文。">
      <Panel title="输出形式">
        <Segmented
          value={mode}
          onChange={v => setMode(v as 'literal' | 'ctor' | 'class')}
          options={[
            { value: 'literal', label: '字面量 /.../ ' },
            { value: 'ctor', label: '构造函数' },
            { value: 'class', label: '字符类 [...]' },
          ]}
        />
        <Field label="flags" hint="常用 g、i、m、s、u；字面量模式下会直接拼在结尾">
          <input
            className="mono"
            value={flags}
            onChange={e => setFlags(e.target.value.replace(/[^gimsuy]/g, ''))}
            style={{ width: 120, padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)' }}
            aria-label="flags"
          />
        </Field>
      </Panel>

      <Panel title="原始字符串">
        <Field label="需要转义的文本" hint={`共 ${result.len} 字，含 ${result.specials} 个正则特殊字符`}>
          <TextBox value={input} onChange={setInput} rows={6} />
        </Field>
      </Panel>

      <Panel title="校验">
        <div className={result.check.startsWith('校验通过') ? 'chip chip-ok' : 'chip'} style={{ display: 'inline-block' }}>
          {result.check}
        </div>
      </Panel>

      <Panel
        title="转义结果"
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
        <ResultBox value={output} rows={6} />
      </Panel>

      <Panel title="特殊字符对照">
        <table className="data-table">
          <thead><tr><th>字符</th><th>含义</th><th>转义写法</th></tr></thead>
          <tbody>
            {[
              ['.', '任意字符', '\\.'],
              ['*', '前项 0 次或多次', '\\*'],
              ['+', '前项 1 次或多次', '\\+'],
              ['?', '前项 0 或 1 次', '\\?'],
              ['^', '行首', '\\^'],
              ['$', '行尾', '\\$'],
              ['[]', '字符类', '\\[ \\]'],
              ['()', '分组', '\\( \\)'],
              ['{}', '量词', '\\{ \\}'],
              ['|', '或', '\\|'],
              ['\\', '转义符', '\\\\'],
            ].map(([c, d, e]) => (
              <tr key={c}>
                <td className="mono">{c}</td>
                <td className="faint">{d}</td>
                <td className="mono">{e}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>字面量模式在 11 个特殊字符前加反斜杠，可直接写进 /.../ 里。</li>
          <li>构造函数模式把原文交给 JSON.stringify，适合动态拼接，不需要手工转义。</li>
          <li>字符类模式额外转义 ] ^ -，只适合把整串当作单个字符集合使用。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
