import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `第一行内容
第二行内容
第三行内容`

export default function TextJoinTool() {
  const [text, setText] = useState(SAMPLE)
  const [mode, setMode] = useState<'join' | 'split'>('join')
  const [sep, setSep] = useState(', ')
  const [trim, setTrim] = useState<'on' | 'off'>('on')
  const [dropEmpty, setDropEmpty] = useState<'on' | 'off'>('on')
  const toast = useToast()

  const output = useMemo(() => {
    if (mode === 'join') {
      const lines = text.split('\n')
      const prepared = trim === 'on' ? lines.map(line => line.trim()) : lines
      const filtered = dropEmpty === 'on' ? prepared.filter(line => line !== '') : prepared
      return filtered.join(sep === '\\n' ? '\n' : sep)
    }
    const parts = text.split(sep === '\\n' ? '\n' : sep)
    const prepared = trim === 'on' ? parts.map(part => part.trim()) : parts
    const filtered = dropEmpty === 'on' ? prepared.filter(part => part !== '') : prepared
    return filtered.join('\n')
  }, [text, mode, sep, trim, dropEmpty])

  const stats = useMemo(() => {
    const lines = text.split('\n')
    return { lines: lines.length, chars: text.length, empty: lines.filter(line => line.trim() === '').length }
  }, [text])

  return (
    <ToolLayout
      title="多行合并与拆分"
      description="把多行文本按指定分隔符合并成一行（做 SQL IN 列表、CSV 字段、数组字面量），或把一行按分隔符拆回多行。"
    >
      <Panel title="原文">
        <TextBox value={text} onChange={setText} rows={8} />
        <div className="faint" style={{ marginTop: 8 }}>
          {stats.lines} 行，{stats.chars} 字符，空行 {stats.empty} 个
        </div>
      </Panel>

      <Panel title="选项">
        <div className="grid2">
          <Field label="操作">
            <Segmented
              value={mode}
              onChange={value => setMode(value as 'join' | 'split')}
              options={[
                { value: 'join', label: '合并成一行' },
                { value: 'split', label: '拆成多行' },
              ]}
            />
          </Field>
          <Field label="分隔符" hint="写 \\n 表示换行，也可用逗号、竖线、分号">
            <Input value={sep} onChange={setSep} placeholder=", " ariaLabel="分隔符" />
          </Field>
          <Field label="去首尾空格">
            <Segmented
              value={trim}
              onChange={value => setTrim(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '去掉' },
                { value: 'off', label: '保留' },
              ]}
            />
          </Field>
          <Field label="跳过空项">
            <Segmented
              value={dropEmpty}
              onChange={value => setDropEmpty(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '跳过' },
                { value: 'off', label: '保留' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel
        title="结果"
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
        <ResultBox value={output} rows={10} />
      </Panel>

      <Panel title="常用组合">
        <table className="data-table">
          <thead>
            <tr>
              <th>场景</th>
              <th>分隔符</th>
              <th>示例输出</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>SQL IN 列表</td><td className="mono">, </td><td className="mono">'a', 'b', 'c'</td></tr>
            <tr><td>JS 数组</td><td className="mono">, </td><td className="mono">a, b, c</td></tr>
            <tr><td>URL 参数</td><td className="mono">&amp;</td><td className="mono">a=1&amp;b=2</td></tr>
            <tr><td>管道分隔</td><td className="mono"> | </td><td className="mono">a | b | c</td></tr>
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
